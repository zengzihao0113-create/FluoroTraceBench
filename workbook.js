/* @license MIT. See LICENSE. */
(function (G) {
  'use strict';
  const LIMIT = Object.freeze({zip: 24 * 1024 * 1024, expanded: 32 * 1024 * 1024, member: 12 * 1024 * 1024, entries: 4096, sheets: 32, rows: 60000, columns: 128, cells: 300000});
  const f = new TextDecoder('utf-8',{fatal:true});
  const OO='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const STR='http://purl.oclc.org/ooxml/officeDocument/relationships';
  const FAIL=(msg)=>{throw new Error(msg);};
  function openZip(b) {
    const v=new DataView(b),u=new Uint8Array(b);
    if(v.byteLength>LIMIT.zip || v.byteLength<22) FAIL('XLSX size invalid or exceeds 24 MiB.');
    const ui=(p)=>v.getUint32(p,true), us=(p)=>v.getUint16(p,true);
    let end=-1;
    for(let i=v.byteLength-22;i>=Math.max(0,v.byteLength-65557);--i){
      if(ui(i)===0x06054b50 && i+22+us(i+20)===v.byteLength){end=i;break;}
    }
    if(end<0) FAIL('Not an XLSX ZIP package (or ZIP end record damaged).');
    const ct=us(end+10), len=ui(end+12), off=ui(end+16);
    if(us(end+4)||us(end+6)||us(end+8)!==ct||ct===65535||ct>LIMIT.entries||off+len!==end)FAIL('Multi-volume, ZIP64, or invalid ZIP directory.');
    let at=off,files=new Map();
    for(let i=0;i<ct;i++){
      if(at+46>off+len||ui(at)!==0x02014b50)FAIL('ZIP central directory malformed.');
      const flags=us(at+8),method=us(at+10),crc=ui(at+16),packed=ui(at+20),size=ui(at+24);
      const nn=us(at+28),ex=us(at+30),co=us(at+32),p=ui(at+42);
      if(at+46+nn+ex+co>off+len||p+30>off)FAIL('ZIP member offsets invalid.');
      // OOXML names normally ASCII; unsupported archive encodings fail without guessing.
      const n=f.decode(u.subarray(at+46,at+46+nn));
      if(n.startsWith('/')||n.includes('\\')||n.includes('\0')||n.split('/').includes('..')||files.has(n))FAIL('Unsafe or repeated ZIP member name.');
      files.set(n,{flags,method,crc,packed,size,p});
      at+=46+nn+ex+co;
    }
    if(at!==off+len)FAIL('ZIP directory length mismatch.');
    let cumulative=0;
    const crcTable=new Uint32Array(256);
    for(let i=0;i<256;i++){let c=i;for(let j=0;j<8;j++)c=(c>>>1)^((c&1)?0xedb88320:0);crcTable[i]=c;}
    function crc32(data){let c=0xffffffff;for(const x of data)c=(c>>>8)^crcTable[(c^x)&255];return (c^0xffffffff)>>>0;}
    async function read(n){
      const a=files.get(n);if(!a)FAIL('Missing XLSX part: '+n);
      const {flags,method,crc,packed,size,p}=a;
      if((flags&1)||![0,8].includes(method)||size>LIMIT.member||(cumulative+=size)>LIMIT.expanded)FAIL('Encrypted, unsupported, or oversized XLSX part: '+n);
      if(ui(p)!==0x04034b50||us(p+8)!==method||((us(p+6)^flags)&1))FAIL('Corrupt local ZIP header.');
      const nl=us(p+26), xl=us(p+28), start=p+30+nl+xl;
      if(start+packed>off||f.decode(u.subarray(p+30,p+30+nl))!==n)FAIL('Corrupt XLSX part name or length.');
      let data;
      if(method===0){if(packed!==size)FAIL('Stored member length mismatch.');data=u.subarray(start,start+packed);}
      else{
        if(typeof DecompressionStream!=='function')FAIL('This browser cannot read XLSX DEFLATE. Use CSV or a recent browser.');
        let stream;
        try{stream=new Blob([u.subarray(start,start+packed)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));}
        catch(_){FAIL('XLSX DEFLATE is unavailable in this browser. Use CSV.');}
        const reader=stream.getReader();
        const z=new Uint8Array(size);let k=0;
        try{
          while(true){const {value,done}=await reader.read();if(done)break;if(k+value.length>z.length){await reader.cancel();FAIL('XLSX decompressed length exceeds ZIP declaration.');}z.set(value,k);k+=value.length;}
        }finally{reader.releaseLock();}
        if(k!==size)FAIL('XLSX decoded length mismatch.');
        data=z;
      }
      if(crc32(data)!==crc)FAIL('XLSX part checksum failed: '+n);
      return f.decode(data);
    }
    return {files,read};
  }
  const by=(n,k)=>Array.from(n.getElementsByTagNameNS('*',k));
  const child=(n,k)=>Array.from(n.children).find(x=>x.localName===k);
  function parseXML(s,n){
    if(/<!\s*(doctype|entity)\b/i.test(s))FAIL('Unsupported XML DTD: '+n);
    const d=new DOMParser().parseFromString(s,'application/xml');
    if(!d.documentElement||by(d,'parsererror').length)FAIL('Invalid XLSX XML: '+n);
    return d;
  }
  function textPieces(node) {
    return by(node,'t').filter(x=>x.parentNode.localName!=='rPh').map(x=>x.textContent).join('');
  }
  function column(ref){
    const m=/^([A-Z]{1,3})([1-9][0-9]{0,6})$/.exec(ref);
    if(!m)FAIL('Invalid A1 cell reference.');
    return [Array.from(m[1]).reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1,Number(m[2])-1];
  }
  async function readXlsx(file) {
    if(!file||typeof file.arrayBuffer!=='function')FAIL('Expected a local XLSX File or Blob.');
    if(file.size>LIMIT.zip)FAIL('XLSX exceeds the 24 MiB import limit.');
    const z=openZip(await file.arrayBuffer());
    const xml=async(n)=>parseXML(await z.read(n),n);
    const book=await xml('xl/workbook.xml'),rels=await xml('xl/_rels/workbook.xml.rels');
    const ids=new Map();
    for(const e of by(rels,'Relationship')){
      const t=e.getAttribute('Target'),id=e.getAttribute('Id'),typ=e.getAttribute('Type')||'';
      if(!t||!id||e.getAttribute('TargetMode')==='External'||!typ.endsWith('/worksheet'))continue;
      const normalized=t.startsWith('/')?t.slice(1):'xl/'+t;
      if(!/^xl\/worksheets\/[a-zA-Z0-9_./-]+\.xml$/.test(normalized)||normalized.split('/').includes('..'))continue;
      if(ids.has(id))FAIL('Repeated worksheet relationship.');
      ids.set(id,normalized);
    }
    const warnings=[],sheets=[],strings=z.files.has('xl/sharedStrings.xml')?by(await xml('xl/sharedStrings.xml'),'si').map(textPieces):[];
    // Excel often serializes dates as numbers with a date cell style.
    // Supported date/time styles are excluded instead of silently becoming wavelengths.
    const styleDates=[];
    if(z.files.has('xl/styles.xml')){
      const st=await xml('xl/styles.xml'), fms=new Map();
      for(const f of by(st,'numFmt')) {
        const id=Number(f.getAttribute('numFmtId')), fmt=f.getAttribute('formatCode')||'';
        const mode=fmt.replace(/"[^"]*"|\\.|_.|\*./g,'').replace(/\[(?![hms]+\])[^\]]*\]/gi,'');
        fms.set(id,/[ymdhHsS]/i.test(mode));
      }
      const builtInDate=(i)=> (i>=14&&i<=22)||(i>=27&&i<=36)||(i>=45&&i<=47)||(i>=50&&i<=58);
      for(const e of Array.from(by(st,'cellXfs')[0]?.children||[]).filter(v=>v.localName==='xf')){
        const t=Number(e.getAttribute('numFmtId'));
        styleDates.push(builtInDate(t)||fms.get(t)===true);
      }
    }

    let count=0;
    const refs=by(book,'sheet');
    if(refs.length>LIMIT.sheets)FAIL('XLSX has more than 32 sheet entries.');
    for(const sh of refs){
      const id=sh.getAttributeNS(OO,'id')||sh.getAttributeNS(STR,'id');
      const name=sh.getAttribute('name')||'(sheet)';
      if(sh.getAttribute('state')==='hidden'||sh.getAttribute('state')==='veryHidden'){warnings.push(name+': hidden sheet skipped.');continue;}
      const member=ids.get(id);
      if(!member){warnings.push(name+': unsupported or external worksheet skipped.');continue;}
      const d=await xml(member), sheet=by(d,'sheetData')[0], matrix=[];
      let formulaCount=0,errorCount=0,rowFallback=-1,lastRow=-1;
      if(!sheet){warnings.push(name+': no sheet data.');continue;}
      for(const rr of Array.from(sheet.children).filter(e=>e.localName==='row')){
        const ind=rr.getAttribute('r'),ri=ind?Number(ind)-1:rowFallback+1;
        rowFallback=ri;
        if(!Number.isInteger(ri)||ri<0||ri>=LIMIT.rows||ri<=lastRow)FAIL('Worksheet row is out of bounds or repeated.');
        lastRow=ri;
        const row=[];let last=-1;
        for(const c of Array.from(rr.children).filter(e=>e.localName==='c')){
          if(++count>LIMIT.cells)FAIL('XLSX exceeds 300,000 visited cells.');
          const ref=c.getAttribute('r'),p=ref?column(ref):[last+1,ri],ci=p[0];
          if(p[1]!==ri||ci<=last)FAIL('Worksheet cell list is inconsistent or out of order.');
          last=ci;
          const val=child(c,'v'),form=child(c,'f'),type=c.getAttribute('t')||'n';
          if(ci>=LIMIT.columns){
            if(val||form||child(c,'is'))FAIL('XLSX data outside first 128 columns.');
            continue;
          }
          if(form){row[ci]='';formulaCount++;continue;}
          if(type==='e'||styleDates[Number(c.getAttribute('s')||0)]===true){row[ci]='';errorCount++;continue;}
          const raw=val?.textContent??'';
          if(type==='inlineStr'){row[ci]=child(c,'is')?textPieces(child(c,'is')):'';}
          else if(type==='s'){
            if(!/^\d+$/.test(raw)||Number(raw)>=strings.length)FAIL('XLSX shared-string reference invalid.');
            row[ci]=strings[Number(raw)];
          }else if(type==='n'){
            const x=Number(raw);
            row[ci]=raw.trim()===''?'':Number.isFinite(x)?x:'';
            if(raw.trim()!==''&&!Number.isFinite(x)) errorCount++;
          }else if(type==='str'){row[ci]=raw;}
          else if(type==='b'||type==='d'){row[ci]='';errorCount++;}
          else{row[ci]='';errorCount++;}
        }
        // Retain blanks and row position. No formula evaluated or gaps interpolated.
        while(matrix.length<ri)matrix.push([]);
        matrix.push(Array.from(row,x=>x??''));
      }
      if(formulaCount)warnings.push(name+': '+formulaCount+' formula cell(s) left blank; export value-only CSV if needed.');
      if(errorCount)warnings.push(name+': '+errorCount+' error, date, logical or invalid cell(s) left blank.');
      if(!matrix.length){warnings.push(name+': empty sheet skipped.');continue;}
      sheets.push({name,matrix,rows:matrix,formulaCount});
    }
    if(!sheets.length)FAIL('No supported visible worksheet.');
    return {sheets,warnings,issues:warnings};
  }
  G.readXlsx=readXlsx;
  G.XLSX_LIMITS=LIMIT;
})(globalThis);
