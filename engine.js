/* Spectrum Lab numerical engine. Pure, offline, no I/O, and no mutation of input arrays. */
(function (host, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module && module.exports) module.exports = api;
  if (host) host.Engine = api;
})(typeof globalThis === "object" ? globalThis : this, function () {
  "use strict";
  const VERSION = "0.1.2";
  const LIMITS = Object.freeze({
    textChars: 16000000, rows: 200000, columns: 128, cells: 2000000,
    fieldChars: 65536, traces: 128, sweepSteps: 2000, sweepWork: 32000000
  });
  const TIE_REL = 1e-9, TIE_ABS = 1e-12, NEAR_REL = 0.01;
  const tag = (code, message, extra) => ({code, message, ...extra});
  const fail = (code, message, extra) => {
    const e = new Error(message);
    e.code = code;
    if (extra) Object.assign(e, extra);
    throw e;
  };
  const finite = x => typeof x === "number" && Number.isFinite(x);
  const trim = x => typeof x === "string" ? x.trim() : (finite(x) ? String(x) : "");
  const missing = q => q === null || q === undefined ||
    (typeof q === "string" && /^(?:\s*|\s*(?:na|n\/a|null|nan|—|-)\s*)$/i.test(q));
  const close = (a,b,rel=TIE_REL,abs=TIE_ABS) => Math.abs(a-b) <= Math.max(abs, rel*Math.max(Math.abs(a),Math.abs(b)));
  function numeric(item, decimalComma=false) {
    if (typeof item === "number") return finite(item) ? item : null;
    if (typeof item !== "string") return null;
    let token = item.trim().replace(/^[−]/,"-");
    if (decimalComma && token.includes(",")) {
      if (token.includes(".") || !/^[+-]?(?:\d+(?:,\d*)?|,\d+)(?:[eE][+-]?\d+)?$/.test(token)) return null;
      token = token.replace(",",".");
    }
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(token)) return null;
    const v=Number(token);
    // Don't silently convert a lexically nonzero number that underflows to zero.
    if (!finite(v) || (v === 0 && /[1-9]/.test(token.split(/[eE]/,1)[0]))) return null;
    return v;
  }
  function waveScale(u) {
    const x=trim(u).toLowerCase().replace(/[µμ]/g,"u");
    if (["nm","nanometer","nanometers","nanometre","nanometres"].includes(x)) return 1;
    if (["um","micrometer","micrometers","micrometre","micrometres","micron","microns"].includes(x)) return 1000;
    if (["å","Å","ångström","ångstrom","angstrom","angstroms"].includes(x)) return 0.1;
    return null;
  }
  function headerUnit(h) {
    const s=clean(h).replace(/[µμ]/g,"u");
    if (/(?:^|[^a-z])(?:wavenumber|frequency|(?:photon )?energy|raman shift)(?:$|[^a-z])|波数|能量/i.test(s) ||
        /(?:^|[^a-z])(?:cm\s*(?:(?:\^|\*\*)?\s*[({]?\s*[-−–]\s*[1¹]\s*[)}]?|⁻¹)|1\s*\/\s*cm)(?:$|[^a-z0-9])/i.test(s) ||
        /(?:^|[^a-z])(?:[kmgt]?hz|[mkg]?ev)(?:$|[^a-z])/i.test(s))return "unsupported";
    if(/(?:^|[^a-z])(?:angstroms?|ångstr[öo]ms?|å)(?:$|[^a-z])/.test(s))return "angstrom";
    if(/(?:^|[^a-z])um(?:$|[^a-z])|micromet/.test(s))return "um";
    if(/(?:^|[^a-z])nm(?:$|[^a-z])|nanomet/.test(s))return "nm";
    return null;
  }
  function rowIsBlank(row) {
    return !row || row.every(v => v==null || (typeof v==="string" && v.trim()===""));
  }
  function delimiterGuess(text, decimalComma=false) {
    // Count unquoted separators in logical records, not occurrences in sample values.
    const candidates=[",","\t",";"];
    let inQuote=false, line="", stats=[];
    for (let i=0; i<text.length && i<65536 && stats.length<25; i++) {
      const c=text[i];
      if (c==='"') {
        if (inQuote && text[i+1]==='"') {i++; continue;}
        inQuote=!inQuote;
      } else if (!inQuote && (c==="\r" || c==="\n")) {
        if (line.trim()) stats.push(line);
        line="";
        if(c==="\r" && text[i+1]==="\n")i++;
      } else if (!inQuote) line+=c;
    }
    if (line.trim()) stats.push(line);
    // Decimal-comma text can otherwise be "successfully" split into plausible but
    // false wavelength and signal columns. Detect an unambiguous numeric layout
    // before generic comma counting, including headerless instrument exports.
    const decimalToken=/^[+-−]?(?:\d+,\d+|,\d+)(?:[eE][+-]?\d+)?$/;
    const decimalLayouts=[["\t",/ *\t+ */],[";",/ *; */],["whitespace",/\s+/]];
    const layouts=decimalLayouts.map(([id,rx])=>{
      let evidence=0;
      for(const line of stats) {
        const cells=line.trim().split(rx);
        if(cells.length>=2 && cells.every(s=>numeric(s,true)!==null) &&
           cells.some(s=>decimalToken.test(s.trim())))evidence++;
      }
      return {id,evidence};
    });
    // Prefer a real tab/semicolon when both it and general whitespace match.
    const bestLayout=layouts.reduce((p,q)=>q.evidence>p.evidence?q:p);
    if(bestLayout.evidence>=2 || (decimalComma&&bestLayout.evidence>=1))return bestLayout.id;
    for (const d of candidates) {
      if (stats.length && stats[0].includes(d) && stats.every(l=>l.split(d).length===stats[0].split(d).length)) {
        // A semicolon header is stronger evidence than commas within decimal samples.
        if (d==="," && stats[0].includes(";"))continue;
        return d;
      }
    }
    const quality=candidates.map((d,i)=>{
      const n=stats.map(l=>l.split(d).length-1);
      return {d,i,score:n.reduce((a,b)=>a+(b>0),0)+(n[0]>0?0.25:0)};
    }).sort((a,b)=>b.score-a.score || a.i-b.i);
    if (quality[0].score>0) return quality[0].d;
    return "whitespace";
  }
  function parseDelimited(input, opts={}) {
    if (typeof input!=="string")fail("text_type","需要字符文本。");
    if (input.length>LIMITS.textChars)fail("file_limit","文本超出浏览器离线字符上限。");
    const text=input.charCodeAt(0)===0xFEFF?input.slice(1):input;
    let d=opts.delimiter || delimiterGuess(text,!!opts.decimalComma);
    if (d===" " || d==="auto-space")d="whitespace";
    if (![",",";","\t","whitespace"].includes(d))fail("delimiter","不支持的分隔符。");
    if (d==="," && opts.decimalComma)fail("decimal_delimiter_conflict","小数逗号须与制表符、空格或分号搭配。");
    const ws=d==="whitespace", matrix=[];
    let row=[], val="", state=0, cells=0, lastBoundary=true, physicalLine=1;
    // states: 0 unquoted, 1 inside double quotes, 2 after closing quote.
    const field=()=>{
      if (row.length>=LIMITS.columns)fail("column_limit","单行列数超过上限。",{line:physicalLine});
      if (++cells>LIMITS.cells)fail("cell_limit","单表单元格总量超过上限。");
      row.push(val); val=""; state=0;
    };
    const line=()=>{
      if (!ws || val!=="" || state===2)field();
      if (matrix.length>=LIMITS.rows)fail("row_limit","数据行数超过上限。");
      matrix.push(row);row=[];val="";state=0;lastBoundary=true;
    };
    for(let i=0;i<text.length;i++){
      const c=text[i];
      if(state===1){
        if(c==='"'){
          if(text[i+1]==='"'){val+='"';i++;}
          else state=2;
        } else {
          if(c==="\r" && text[i+1]==="\n"){val+="\r\n";i++;physicalLine++;}
          else {val+=c;if(c==="\r" || c==="\n")physicalLine++;}
        }
      } else if(c==="\r" || c==="\n"){
        line();if(c==="\r" && text[i+1]==="\n")i++;physicalLine++;
        continue;
      } else if(ws ? (c===" " || c==="\t") : (c===d)){
        if(!ws || val!=="" || state===2)field();
      } else if(state===2) {
        // Permit only layout spaces after the closing quote.
        if(c!==" " && c!=="\t")fail("quote_syntax","闭合引号后存在非分隔字符。",{line:physicalLine});
      } else if(c==='"') {
        if(val.trim()!=="")fail("quote_syntax","未转义的双引号。",{line:physicalLine});
        val="";state=1;
      } else {
        val+=c;
      }
      if(val.length>LIMITS.fieldChars)fail("field_limit","单元格文字超过上限。",{line:physicalLine});
      lastBoundary=false;
    }
    if(state===1)fail("quote_unclosed","结束时仍有未闭合双引号。",{line:physicalLine});
    if(!lastBoundary)line();
    const first=matrix.findIndex(r=>!rowIsBlank(r));
    const headers=first<0?[]:matrix[first].slice();
    return {matrix, headers, rows:first<0?[]:matrix.slice(first+1), delimiter:d};
  }
  function uniformKind(k) {
    const v=trim(k).toLowerCase();
    if (["emission","pl","发射"].includes(v)) return "emission";
    if (["absorption","absorbance","吸收"].includes(v)) return "absorption";
    if (["excitation","激发"].includes(v)) return "excitation";
    return "unknown";
  }
  function importMatrix(matrix, opts={}) {
    const issues=[], series=[];
    if (!Array.isArray(matrix) || matrix.length===0)return {series,issues:[tag("empty_data","无可导入数据。")]};
    if (matrix.length>LIMITS.rows)return {series,issues:[tag("row_limit","单表数据行过多。")]};
    let ncol=0,cells=0;
    for(const r of matrix){
      if(!Array.isArray(r))return {series,issues:[tag("matrix_shape","矩阵每行须为数组。")]};
      ncol=Math.max(ncol,r.length);cells+=r.length;
      if(ncol>LIMITS.columns || cells>LIMITS.cells)return {series,issues:[tag("cell_limit","单表列数或有效单元格总量超过上限。")]};
    }
    const first=matrix.findIndex(r=>!rowIsBlank(r));
    if(first<0 || ncol<2)return {series,issues:[tag("empty_data","至少需要波长列与一个信号列。")]};
    let headerRow=opts.headerRow;
    if(headerRow===undefined) {
      const content=matrix[first].filter(v=>!missing(v));
      headerRow=content.length>=2 && content.every(v=>numeric(v,!!opts.decimalComma)!==null)?null:first;
    } else if(headerRow===-1) headerRow=null;
    if(headerRow!==null && (!Number.isInteger(headerRow) || headerRow<0 || headerRow>=matrix.length)){
      return {series,issues:[tag("header_row","表头行索引不在文件范围内。")]};
    }
    const dataStart=opts.dataStart===undefined?(headerRow===null?first:headerRow+1):opts.dataStart;
    if(!Number.isInteger(dataStart) || dataStart<0 || dataStart>=matrix.length || (headerRow!==null && dataStart<=headerRow)){
      return {series,issues:[tag("data_start","表头之后没有有效数据，或指定起始行无效。")]};
    }
    const headers=headerRow===null?[]:matrix[headerRow].map(trim);
    function col(c, code) {
      if(Number.isInteger(c) && c>=0 && c<ncol)return c;
      if(typeof c==="string"){
        const k=headers.flatMap((h,i)=>h===c?[i]:[]);
        if(k.length===1)return k[0];
        fail(code,"列名不存在或重复，请指定列序号。",{column:c});
      }
      fail(code,"列索引不存在。",{column:c});
    }
    const hLabel=(i)=>headers[i] || "列 "+String(i+1);
    const rawSource=trim(opts.source || opts.fileName || "");
    const lead=trim(opts.idPrefix || rawSource) || "S";
    const requestedUnit=opts.wavelengthUnit || (opts.metadata && opts.metadata.wavelengthUnit) || null;
    const unit=requestedUnit || "nm";
    if(!waveScale(unit))return {series,issues:[tag("wavelength_unit","波长单位须为 nm、μm/um 或 Å/angstrom，不能当作能量/波数。")]};
    let columns,xcol,by;
    try {
      xcol=col(opts.xColumn===undefined?0:opts.xColumn,"x_column");
      by=opts.groupColumn==null?null:col(opts.groupColumn,"group_column");
      if(by!==null && by===xcol) fail("group_column","组别列不能与波长列相同。");
      if(opts.columns!==undefined){
        if(!Array.isArray(opts.columns) || !opts.columns.length)fail("columns","显式映射必须列出需要导入的信号列。");
        columns=opts.columns.map(c=>({
          ...c,xColumn:col(c.xColumn===undefined?xcol:c.xColumn,"x_column"), yColumn:col(c.yColumn,"y_column")
        }));
      } else {
        let ys=opts.yColumns!==undefined?opts.yColumns:(opts.yColumn!==undefined?[opts.yColumn]:null);
        if(ys==null)ys=Array.from({length:ncol},(_,i)=>i).filter(i=>i!==xcol && i!==by);
        if(!Array.isArray(ys))fail("y_column","yColumns 应是列号/唯一表头数组。");
        columns=ys.map(y=>({xColumn:xcol,yColumn:col(y,"y_column")}));
      }
      if(!columns.length || columns.length>LIMITS.traces)fail("trace_limit","信号列数量无效或超过上限。");
      if(columns.some(c=>c.xColumn===c.yColumn))fail("axes_same","波长列和信号列不能相同。");
      if(by!==null && (columns.length!==1 || by===columns[0].xColumn || by===columns[0].yColumn)){
        fail("long_format","长表需要明示 1 个波长列、1 个信号列、1 个组别列。");
      }
    } catch(err) {
      return {series,issues:[tag(err.code || "mapping",err.message,{column:err.column})],headers};
    }
    const groups=new Map();
    if(by!==null){
      let missingGroups=0; const missingExamples=[];
      for(let i=dataStart;i<matrix.length;i++){
        const r=matrix[i], k=trim(r[by]);
        if(!k){
          if(!rowIsBlank(r)){missingGroups++;if(missingExamples.length<8)missingExamples.push(i+1);}
          continue;
        }
        if(!groups.has(k)){
          if(groups.size>=LIMITS.traces)return {series:[], issues:[...issues,tag("trace_limit","长表组数超过上限。")]};
          groups.set(k,[]);
        }
        groups.get(k).push(i);
      }
      if(missingGroups){
        // A missing key could hide an internal break in any group; fail the long table closed.
        return {series:[],issues:[...issues,tag("missing_group","长表有数据行缺少组别，不能推测所属曲线。",{count:missingGroups,rows:missingExamples})],headers};
      }
    } else groups.set("",null);
    const dcomma=!!opts.decimalComma;
    const defaultMetadata={wavelengthUnit:unit,phase:"",solvent:"",excitationNm:null,instrument:"",
      sourceGroup:"",settingsGroup:"",intensityUnit:"",scale:"unknown",scaleEvidence:""};
    let seq=0, tracedCells=0;
    const reportedAxes=new Set();
    for(const [group,indices] of groups){
      for(const config of columns){
        const xi=config.xColumn,yi=config.yColumn, indexCount=indices?indices.length:matrix.length-dataStart;
        const at=j=>indices?indices[j]:dataStart+j;
        let a=0,b=indexCount-1;
        // A column may have empty margins. They are outside its support, not zeros.
        while(a<=b && missing(matrix[at(a)][yi]))a++;
        while(b>=a && missing(matrix[at(b)][yi]))b--;
        if(b<a){
          issues.push(tag("empty_series","该信号列没有任何观测值。",{column:yi+1,label:group||hLabel(yi)}));continue;
        }
        if((tracedCells+=(b-a+1)*2)>LIMITS.cells) {
          return {series:[],issues:[...issues,tag("trace_limit","选中曲线累积数据超过安全上限。")],headers};
        }
        const x=[], y=[], rowNumbers=[], issueCounts=new Map();
        const label=trim(config.label)||group||hLabel(yi);
        const id=lead+":"+(++seq);
        const declared=headerUnit(headers[xi]);
        const chosenUnit=config.wavelengthUnit || config.metadata?.wavelengthUnit || requestedUnit;
        if(declared==="unsupported" || (declared && chosenUnit && waveScale(declared)!==waveScale(chosenUnit))){
          issues.push(tag(declared==="unsupported"?"non_wavelength_axis":"wavelength_unit_conflict",
            declared==="unsupported"?"轴明示为波数、能量或频率；不能当作 nm。":"波长表头与选择的单位冲突；不自动改写单位。",
            {column:xi+1,label}));continue;
        }
        const thisUnit=chosenUnit||declared||unit;
        if(!waveScale(thisUnit)){issues.push(tag("wavelength_unit","波长单位不受支持。",{column:xi+1,label}));continue;}
        if(!declared&&!chosenUnit&&!reportedAxes.has(xi)){
          issues.push(tag("wavelength_unit_assumed","原轴未标波长单位，暂按 nm 读取。请用原始记录核实后比较。",{column:xi+1}));
          reportedAxes.add(xi);
        }
        function note(code,message,row){
          const o=issueCounts.get(code)||{count:0,exampleRows:[],message};
          if(o.exampleRows.length<8)o.exampleRows.push(row+1);
          o.count++;issueCounts.set(code,o);
        }
        for(let j=a;j<=b;j++){
          const sourceRow=at(j), r=matrix[sourceRow], wx=numeric(r[xi],dcomma), vy=numeric(r[yi],dcomma);
          if(wx===null)note(missing(r[xi])?"missing_wavelength":"invalid_wavelength","缺失或无效波长；不猜测未知点的轴位置。",sourceRow);
          if(vy===null)note(missing(r[yi])?"missing_intensity":"invalid_intensity","缺失/非数值信号；不会补零或跨断点插值。",sourceRow);
          x.push(wx);y.push(vy);rowNumbers.push(sourceRow+1);
        }
        const rowIssues=[...issueCounts].map(([code,o])=>tag(code,o.message,{id,label,count:o.count,rows:o.exampleRows}));
        issues.push(...rowIssues);
        if (x.length<2)issues.push(tag("insufficient_points","该信号列不足 2 个点，仅保留作原始记录。",{id,label}));
        const metadata={...defaultMetadata,...(opts.metadata||{}),...(config.metadata||{})};
        metadata.wavelengthUnit=thisUnit;
        if(!metadata.wavelengthUnitEvidence)metadata.wavelengthUnitEvidence=declared?"column_header":chosenUnit?"provided":"assumed_nm_pending_user_check";
        series.push({id,label,kind:uniformKind(config.kind || opts.kind || metadata.kind),wavelengths:x,values:y,metadata,
          provenance:{source:rawSource,sheet:trim(opts.sheet),group:group||null,headerRow:headerRow===null?null:headerRow+1,
            xColumn:xi+1,yColumn:yi+1,rowNumbers,delimiter:opts.delimiter||null,decimalComma:dcomma},issues:rowIssues});
      }
    }
    return {series,issues,headers,headerRow,dataStart,source:rawSource};
  }
  function importDelimited(text, opts={}) {
    try {
      const r=parseDelimited(text,opts);
      return {...importMatrix(r.matrix,{...opts,delimiter:r.delimiter}),delimiter:r.delimiter};
    } catch(err) {
      return {series:[],issues:[tag(err.code || "parse_error",err.message,{line:err.line})]};
    }
  }

  function median(a) {
    const b=a.slice().sort((x,y)=>x-y), mid=b.length>>1;
    return b.length%2 ? b[mid] : b[mid-1]/2+b[mid]/2;
  }
  function lower(a,v) {
    let i=0,j=a.length;
    while(i<j){const m=(i+j)>>>1;if(a[m]<v)i=m+1;else j=m;}
    return i;
  }
  function prepare(s, opts={}) {
    const issues=[], flags=[];
    function block(code,msg,details){return {ok:false,code,issues:[...issues,tag(code,msg,details)],flags,domain:null,preview:null};}
    const ax=s?.wavelengths, ay=s?.values;
    const raw={wavelengths:Array.isArray(ax)?ax.slice():[],values:Array.isArray(ay)?ay.slice():[],
      wavelengthUnit:s?.metadata?.wavelengthUnit || s?.wavelengthUnit || "nm"};
    if(!Array.isArray(ax) || !Array.isArray(ay) || ax.length!==ay.length || ax.length<2 || ax.length>LIMITS.rows) {
      return {...block("invalid_arrays","波长与信号须为等长数组，至少 2 点且不超过安全上限。"),raw};
    }
    const scale=waveScale(raw.wavelengthUnit);
    if(!scale)return {...block("wavelength_unit","没有受支持的波长单位；不猜测能量轴或波数轴。"),raw};
    const x=ax.map(v=>finite(v)?v*scale:null);
    const y=ay.map(v=>finite(v)?v:null);
    if(x.some(v=>!finite(v) || v<=0))return {...block("invalid_wavelength","存在缺失、非有限或非正波长，不能确定轴位置。"),raw};
    if(x[0]>x[x.length-1]){x.reverse();y.reverse();flags.push("axis_reversed");}
    let anyNegative=false, anyFold=false, anyDuplicate=false;
    for(let i=1;i<x.length;i++){
      if(x[i]<x[i-1])anyFold=true;
      if(x[i]===x[i-1])anyDuplicate=true;
    }
    if(anyFold || anyDuplicate) {
      if(anyFold)issues.push(tag("non_monotonic_axis","原轴不是单调升序或降序，未排序。"));
      if(anyDuplicate || new Set(x).size!==x.length)issues.push(tag("duplicate_wavelength","重复波长不自动求平均或选择其一。"));
      return {ok:false,code:issues[0].code,issues,flags,domain:null,raw,preview:null};
    }
    if(x.length===2)flags.push("only_two_wavelengths");
    if(scale!==1)flags.push("wavelength_converted_to_nm");
    let a=y.findIndex(finite),b=y.length-1;
    while(b>=0 && !finite(y[b]))b--;
    if(a<0 || a===b)return {...block("insufficient_values","有效强度点少于 2 个。"),raw};
    if(a>0 || b<y.length-1)flags.push("unobserved_signal_margins");
    const step=[];
    for(let j=a+1;j<=b;j++)step.push(x[j]-x[j-1]);
    const med=median(step);
    if(step.some(dx=>Math.abs(dx-med)>Math.max(1e-6,med*1e-4)))flags.push("nonuniform_grid");
    const userGap=opts.gapMax;
    if(userGap!==undefined && userGap!==null && userGap!=="" && (!finite(userGap) || userGap<=0)){
      return {...block("gap_limit_invalid","采样间距上限必须是正数（nm）。"),raw};
    }
    const gapLimit=(finite(userGap)&&userGap>0) ? userGap:Math.max(5,3*med);
    const gaps=[], segments=[];
    let segment={wavelengths:[x[a]],values:[y[a]]};
    let prev=a;
    for(let j=a+1;j<=b;j++){
      if(!finite(y[j]))continue;
      const delta=x[j]-x[prev];
      if(j-prev>1 || delta>gapLimit) {
        gaps.push({start:x[prev],end:x[j],gapNm:delta,reason:j-prev>1?"missing_signal":"sampling_gap",missingPoints:j-prev-1});
        segments.push(segment);
        segment={wavelengths:[],values:[]};
      }
      segment.wavelengths.push(x[j]); segment.values.push(y[j]);prev=j;
    }
    segments.push(segment);
    if(gaps.some(g=>g.reason==="missing_signal"))flags.push("internal_missing_signal");
    if(gaps.some(g=>g.reason==="sampling_gap"))flags.push("wide_sampling_gap");
    anyNegative=y.some(v=>finite(v)&&v<0);
    if(anyNegative)flags.push("negative_intensity_present");
    return {ok:true,code:"ok",issues,flags,x,y,
      domain:{start:x[a],end:x[b]},raw,preview:{wavelengths:x,values:y,segments},
      medianStep:med,gapLimitNm:gapLimit,gaps};
  }
  function sample(p,v) {
    const i=lower(p.x,v);
    if(p.x[i]===v)return p.y[i];
    if(i===0 || i===p.x.length || !finite(p.y[i-1]) || !finite(p.y[i]))return null;
    const t=(v-p.x[i-1])/(p.x[i]-p.x[i-1]);
    return (1-t)*p.y[i-1]+t*p.y[i];
  }
  function cutTrace(p,start,end) {
    if(!finite(start)||!finite(end)||!(start<end))return {ok:false,code:"invalid_window",issues:[tag("invalid_window","窗口必须给出两个递增的有限波长（nm）。")]};
    if(start<p.domain.start || end>p.domain.end)return {ok:false,code:"window_outside_observed",issues:[tag("window_outside_observed","窗口超出实测支持区间；不外推。",{domain:p.domain})]};
    const gaps=p.gaps.filter(g=>g.start<end && g.end>start);
    if(gaps.length)return {ok:false,code:"window_crosses_gap",issues:[tag("window_crosses_gap","窗口穿过缺失信号或过大采样间隔；不跨缺口积分/插值。",{gaps})]};
    const x=[start], y=[sample(p,start)], observed=[false];
    let i=lower(p.x,start);
    if(p.x[i]===start){observed[0]=true;i++;}
    for(;i<p.x.length&&p.x[i]<end;i++){
      x.push(p.x[i]);y.push(p.y[i]);observed.push(true);
    }
    x.push(end);y.push(sample(p,end));observed.push(p.x[i]===end);
    if(y.some(v=>!finite(v)))return {ok:false,code:"invalid_interpolation",issues:[tag("invalid_interpolation","边界不具备有限的双侧数值。")]};
    return {ok:true,x,y,observed,start,end};
  }
  function add(term,s) {
    // Neumaier compensated summation keeps cancelling background contributions.
    const q=s.sum+term;
    if(Math.abs(s.sum)>=Math.abs(term))s.err+=(s.sum-q)+term;
    else s.err+=(term-q)+s.sum;
    s.sum=q;
  }
  function fraction(a,b) {
    // a and b nonnegative magnitudes. Prevent overflow when a+b is huge.
    const m=Math.max(a,b);
    return m===0?0:(a/m)/(a/m+b/m);
  }
  function integrate(x,y) {
    const s={sum:0,err:0}, p={sum:0,err:0};
    for(let i=1;i<x.length;i++){
      const w=x[i]-x[i-1], a=y[i-1], b=y[i];
      const t=w*(a/2+b/2);
      add(t,s);
      if(a>=0 && b>=0)add(t,p);
      else if(a>0)add((a/2)*(w*fraction(a,-b)),p);
      else if(b>0)add((b/2)*(w*fraction(b,-a)),p);
    }
    const signed=s.sum+s.err, clipped=p.sum+p.err;
    if(!finite(signed)||!finite(clipped))return null;
    return {signedArea:signed,clippedArea:clipped};
  }
  function crossing(a,b,u,v,target) {
    if(target===u)return a;
    if(target===v)return b;
    const m=Math.max(Math.abs(u),Math.abs(v),Math.abs(target));
    const t=fraction(Math.abs(u/m-target/m),Math.abs(v/m-target/m));
    return a+(b-a)*t;
  }
  function fullWidth(x,y,maxValue) {
    if(!(maxValue>0))return {fwhm:null,fwhmStatus:"nonpositive_peak",halfLevel:null,intervals:[],unresolvedPeaks:false};
    const h=maxValue/2, runs=[];
    let open=y[0]>=h ? x[0]:null;
    for(let i=1;i<x.length;i++) {
      const was=y[i-1]>=h, now=y[i]>=h;
      if(!was && now)open=crossing(x[i-1],x[i],y[i-1],y[i],h);
      if(was && !now){
        const end=crossing(x[i-1],x[i],y[i-1],y[i],h);
        if(open!==null && end>open)runs.push([open,end]);
        open=null;
      }
    }
    if(open!==null && x[x.length-1]>open)runs.push([open,x[x.length-1]]);
    // Exactly half height at the boundary is reported as edge-limited too.
    const edge=y[0]>=h || y[y.length-1]>=h, multi=runs.length>1;
    return {fwhm:!edge&&!multi&&runs.length===1?runs[0][1]-runs[0][0]:null,
      fwhmStatus:multi?"multiple_halfmax_regions":edge?"edge_truncated":runs.length===1?"ok":"unresolved",
      halfLevel:h, fwhmIntervals:runs, intervals:runs, unresolvedPeaks:multi, edgeLimited:edge};
  }
  function stats(t) {
    const areas=integrate(t.x,t.y);
    if(!areas)return null;
    let max=-Infinity, imax=-1, peak=-Infinity, wPeak=-1;
    const ties=[], localMaxima=[];
    for(let i=0;i<t.x.length;i++) {
      if(t.y[i]>peak){peak=t.y[i];wPeak=i;}
      if(t.observed[i] && t.y[i]>max){max=t.y[i];imax=i;}
    }
    for(let i=0;i<t.x.length;i++)if(t.observed[i] && t.y[i]===max)ties.push(t.x[i]);
    for(let i=1;i<t.x.length-1;){
      let j=i;
      while(j+1<t.y.length && t.y[j+1]===t.y[i])j++;
      if(j<t.y.length-1 && t.observed[i] && t.y[i]>t.y[i-1] && t.y[j]>t.y[j+1]){
        localMaxima.push({nm:t.x[i],value:t.y[i],plateauEnd:t.x[j]});
      }
      i=j+1;
    }
    const peakNm=imax<0?null:t.x[imax], peakValue=imax<0?null:max;
    const edgePeak=t.y[0]===peak || t.y[t.y.length-1]===peak;
    const highEdges=peak>0 && (t.y[0]>=peak*0.1 || t.y[t.y.length-1]>=peak*0.1);
    const flags=[...(edgePeak?["peak_on_window_edge"]:[]),...(highEdges?["edges_signal_high"]:[]),
      ...(ties.length>1?["tied_measured_maxima"]:[]),...(imax<0?["no_observed_knots_in_window"]:[]),
      ...(localMaxima.length>1?["multiple_local_maxima"]:[])];
    const width=fullWidth(t.x,t.y,peak);
    if(width.unresolvedPeaks)flags.push("multiple_halfmax_regions");
    else if(peak>0 && localMaxima.filter(z=>z.value>peak/2).length>1){
      width.fwhm=null;
      width.fwhmStatus="multiple_peaks_in_halfmax_envelope";
      width.unresolvedPeaks=true;
      flags.push("multiple_peaks_in_halfmax_envelope");
    }
    if(width.edgeLimited)flags.push("fwhm_edge_truncated");
    return {metrics:{...areas,peakNm,peakValue,
      peak:{nm:peakNm,value:peakValue,tiedWavelengths:ties,edge:edgePeak,localMaxima},
      windowPeak:{nm:t.x[wPeak],value:peak,observed:t.observed[wPeak]},
      ...width,endpointValues:[t.y[0],t.y[t.y.length-1]],measuredPoints:t.observed.filter(v=>v).length},flags};
  }
  function normalization(t,m,mode,negativeMode) {
    const clipNegative=["clip","clipped","zero"].includes(negativeMode);
    const xs=[t.x[0]],ys=[clipNegative?Math.max(0,t.y[0]):t.y[0]],obs=[t.observed[0]];
    for(let i=1;i<t.x.length;i++){
      if(clipNegative && ((t.y[i-1]<0&&t.y[i]>0)||(t.y[i-1]>0&&t.y[i]<0))){
        const z=crossing(t.x[i-1],t.x[i],t.y[i-1],t.y[i],0);
        if(z>t.x[i-1]&&z<t.x[i]){xs.push(z);ys.push(0);obs.push(false);}
      }
      xs.push(t.x[i]);ys.push(clipNegative?Math.max(0,t.y[i]):t.y[i]);obs.push(t.observed[i]);
    }
    const key=mode==="max"?"peak":mode==="positive-area"?"area":mode||"none";
    let v=1;
    if(key==="peak")v=m.windowPeak.value;
    else if(key==="area")v=m.clippedArea;
    else if(key!=="none" && key!=="raw")return {ok:false,issue:tag("normalization_mode","不支持的归一化模式。")};
    if(!finite(v)||v<=0)return {ok:false,issue:tag("normalization_zero","峰值/正部积分非正，不能归一化。")};
    const values=ys.map(y=>y/v);
    if(values.some(q=>!finite(q)))return {ok:false,issue:tag("normalization_overflow","该尺度超出有限数值范围。")};
    return {ok:true,wavelengths:xs,values,negativeMode:clipNegative?"clipped":"signed",
      normalization:{mode:key==="raw"?"none":key,factor:v,unit:key==="area"?"nm^-1":key==="peak"?"dimensionless":"source unit",
        note:key==="area"?"除以窗口内正部积分。":key==="peak"?"除以窗口内正峰。":""},interpolated:obs.map(v=>!v)};
  }
  function keepFraction(q,b,signed=false) {
    if(!finite(q)||!finite(b)||b<=0||q<0)return null;
    const value=q/b;
    if(!finite(value))return null;
    return !signed && value>1 && close(value,1,1e-12,1e-15)?1:value;
  }
  function analyzePrepared(p, opts={}) {
    const failOut=(code,issues,window=null)=>({ok:false,code,issues,flags:p.flags.slice(),window,domain:p.domain,
      raw:p.raw,preview:p.preview,gaps:p.gaps||[],gapLimitNm:p.gapLimitNm??null,medianStepNm:p.medianStep??null,
      metrics:null,processed:null});
    if(!p.ok)return failOut(p.code,p.issues);
    const start=opts.start??p.domain.start,end=opts.end??p.domain.end;
    const t=cutTrace(p,start,end);
    if(!t.ok)return failOut(t.code,[...p.issues,...t.issues],{start,end});
    const v=stats(t);
    if(!v)return failOut("arithmetic_overflow",[tag("arithmetic_overflow","积分结果超出浮点运算范围。")],{start,end});
    const issues=p.issues.slice(), flags=[...p.flags,...v.flags];
    const refStart=opts.referenceStart??p.domain.start, refEnd=opts.referenceEnd??p.domain.end;
    let reference=null;
    if(refStart<=start && end<=refEnd) {
      if(refStart===start&&refEnd===end)reference={signedArea:v.metrics.signedArea,clippedArea:v.metrics.clippedArea};
      else {
        const rr=cutTrace(p,refStart,refEnd);
        if(rr.ok)reference=integrate(rr.x,rr.y);
        if(!reference)issues.push(tag("reference_unavailable","参考窗未完整观测或跨过缺口；当前窗的面积可读，留存率不算。",{referenceCode:rr.code||"arithmetic_overflow"}));
      }
    } else issues.push(tag("reference_does_not_contain_window","参照窗必须包含当前窗，才计算留存率。"));
    const m={...v.metrics,signedRetention:reference?keepFraction(v.metrics.signedArea,reference.signedArea,true):null,
      clippedRetention:reference?keepFraction(v.metrics.clippedArea,reference.clippedArea):null};
    if(m.signedRetention!==null&&m.signedRetention>1&&!close(m.signedRetention,1,1e-12,1e-15))flags.push("signed_retention_over_100");
    const plot=normalization(t,m,opts.normalize||"none",opts.negativeMode);
    if(!plot.ok)issues.push(plot.issue);
    return {ok:true,code:"ok",issues,flags,domain:p.domain,window:{start,end},
      referenceWindow:{start:refStart,end:refEnd},reference,metrics:m,processed:plot.ok?plot:null,
      raw:p.raw,preview:p.preview,gaps:p.gaps,gapLimitNm:p.gapLimitNm,medianStepNm:p.medianStep};
  }
  function analyze(s,opts={}){return analyzePrepared(prepare(s,opts),opts);}
  function transform(s,opts={}){return analyze(s,opts);}
  function window(s,start,end,opts={}) {
    return analyze(s,typeof start==="object"?start:{...opts,start,end,normalize:"none"});
  }

  const clean = x=>trim(x).toLowerCase().replace(/\s+/g," ");
  const absent = x=>!clean(x)||/^(?:unknown|unreported|not reported|n\/a|未知|未注明|未报告|-|—)$/.test(clean(x));
  function comparisonMeta(items) {
    const shape=[], diagnostic=[], absolute=[];
    const mm=items.map(s=>s.metadata||{});
    const field=(dest,name,label,required=true)=>{
      const v=mm.map(m=>m[name]);
      if(required&&v.some(absent))dest.push(tag("missing_"+name,"缺少可追溯的"+label+"。"));
      // SI prefixes are case-sensitive: mW and MW are not interchangeable.
      const key=["intensityUnit","concentration","sampleBasis"].includes(name)?trim:clean;
      if(new Set(v.filter(x=>!absent(x)).map(key)).size>1)
        dest.push(tag("mismatched_"+name,label+"不一致；工具不自行混排。"));
    };
    if(items.length<2)shape.push(tag("not_enough_series","至少需要两条曲线才做组内排序。"));
    const k=items.map(s=>uniformKind(s.kind||s.metadata?.kind));
    if(k.some(c=>c==="unknown"))shape.push(tag("unknown_spectrum_kind","不知道曲线类型，只能逐条查看。"));
    if(new Set(k).size>1)shape.push(tag("different_spectrum_kind","发射、激发、吸收的面积不能混排。"));
    field(shape,"sourceGroup","共同来源/面板");
    field(shape,"settingsGroup","测量与设计分层说明");
    if(items.some((r,i)=>!waveScale(mm[i].wavelengthUnit || r.wavelengthUnit) ||
      clean(mm[i].wavelengthUnitEvidence).endsWith("_pending_user_check")))
      shape.push(tag("wavelength_unit_unverified","波长单位缺失或仍为导入临时假定；核实后再做比较。"));
    for(const [key,label] of [["phase","相态"],["solvent","溶剂体系"],["instrument","仪器"],["gain","增益设置"],
       ["geometry","光路几何"],["excitationNm","激发波长"],["emissionMonitorNm","监测发射波长"]])field(shape,key,label,false);
    const scales=mm.map(m=>clean(m.scale || "unknown"));
    if(scales.some(x=>!["author_shared","calibrated_shared"].includes(x)) || new Set(scales).size!==1){
      diagnostic.push(tag("unverified_shared_scale","独立归一、未知尺度或不同尺度声明不能排名原信号。"));
    }
    const normalizationInfo=mm.some(m => {
      if(m.normalized===true)return true;
      return [m.normalization,m.sourceNormalization].some(v=>{
        const n=clean(v).replace(/(?:not|non|without|no)[ _-]+normali[sz](?:ed|ation|ing)|un-normali[sz]ed|unnormali[sz]ed|未归一|不归一/g,"");
        return /normali[sz](?:ed|ation|ing)|(?:per|independent)[ _-][a-z _-]*norm|scaled\s+to\s+(?:the )?(?:peak|unit)|归一/.test(n)
          || ["max","peak","area","unit peak","unit area"].includes(n);
      });
    });
    if(normalizationInfo)diagnostic.push(tag("source_normalized","源数据已独立归一，不能由标尺声明恢复振幅。"));
    if(mm.some(m=>/shape_only|scale_unverified|conditions_unverified|not_(?:cross|comparable)/.test(clean(m.raw_intensity_comparability || m.rawIntensityComparability))))
      diagnostic.push(tag("source_scale_restricted","来源标明只可比较形状或强度不可比，不能由标尺声明覆盖。"));
    // Unknown settings are already gated more strictly in the UI for imported files.
    // Explicitly conflicting acquisition parameters invalidate any shared-scale claim.
    field(diagnostic,"exposureMs","曝光/积分时间（ms）",false);
    field(diagnostic,"instrumentCorrection","仪器/探测器响应处理",false);
    field(diagnostic,"responseCalibration","仪器响应校准依据",false);
    field(diagnostic,"intensityUnit","共享强度单位");
    if(mm.some(m=>absent(m.scaleEvidence)))diagnostic.push(tag("missing_scale_evidence","需要共同信号尺度的来源依据，而不是同列名或随手标注。"));
    if(scales.some(x=>x!=="calibrated_shared"))absolute.push(tag("not_calibrated","同图作者相对信号并非经校准的绝对强度。"));
    // The offline reference unit allowlist is deliberately narrow; no silent unit conversion.
    const canonicalUnit = x => trim(x).replace(/[µμ]/g,"u").replace(/[·⋅]/g," ").replace(/[−–]/g,"-")
      .replace(/⁻¹/g,"^-1").replace(/⁻²/g,"^-2").replace(/\s+/g,"");
    const physicalUnits=new Set(["W/nm","W nm^-1","mW/nm","mW nm^-1","uW/nm","uW nm^-1",
      "photons/s/nm","photons s^-1 nm^-1","W/m^2/nm","W m^-2 nm^-1"].map(canonicalUnit));
    if(mm.some(m=>!physicalUnits.has(canonicalUnit(m.intensityUnit))))absolute.push(tag("unit_not_absolute",
      "绝对校准排序仅接受明确物理谱密度单位（如 W/nm 或 photons/s/nm），不接受相对、任意或计数单位。"));
    if(k.some(v=>v!=="emission"))absolute.push(tag("absolute_emission_only","绝对物理谱密度模式仅供发射使用。吸收/激发可各走自己的组内相对口径。"));
    for(const [n,label] of [["instrument","仪器/探测器"],["phase","相态"],["gain","固定共享增益"],["exposureMs","固定曝光/积分时间（ms）"],
      ["geometry","相同光路与采集几何"],["sampleBasis","配对浓度/样品比较口径"],["responseCalibration","有效范围内的仪器响应校准依据"]]){
      if(n==="exposureMs" || n==="responseCalibration") {
        if(mm.some(m=>absent(m[n])))absolute.push(tag("missing_"+n,"缺少可追溯的"+label+"。"));
      } else field(absolute,n,label);
    }
    if(mm.some(m=>!(numeric(m.exposureMs)>0)))absolute.push(tag("exposure_invalid","曝光/积分时间必须是正数 ms。"));
    // A stated differing concentration invalidates an absolute comparison, even if other fields are copied.
    field(absolute,"concentration","样品浓度",false);
    if(k.some(s=>s==="emission") && mm.some(m=>!(numeric(m.excitationNm)>0))){
      absolute.push(tag("missing_excitation","发射绝对尺度排序需要明确同一激发设置。"));
    }
    if(k.some(s=>s==="excitation") && mm.some(m=>!(numeric(m.emissionMonitorNm)>0))){
      absolute.push(tag("missing_emission_monitor","激发绝对尺度排序需要明确同一监测通道。"));
    }
    return {shape,diagnostic:[...shape,...diagnostic],absolute:[...shape,...diagnostic,...absolute]};
  }
  function compareValue(a,b,rel=TIE_REL,abs=0){
    return close(a,b,rel,abs)?0:a>b?1:-1;
  }
  function rank(entries,abs=0) {
    if(!entries.length || entries.some(r=>!finite(r.value)))return null;
    const list=entries.slice().sort((a,b)=>b.value>a.value?1:b.value<a.value?-1:0);
    const best=list[0].value;
    const leaders=list.filter(q=>compareValue(q.value,best,TIE_REL,abs)===0).map(q=>q.id);
    const nearLeaders=list.filter(q=>compareValue(q.value,best,NEAR_REL,abs)===0).map(q=>q.id);
    return {leaders,nearLeaders,entries:list.map(q=>({...q,rank:1+list.filter(p=>compareValue(p.value,q.value,TIE_REL,abs)>0).length})),
      relativeTie:TIE_REL,absoluteTie:abs,nearRelative:NEAR_REL};
  }
  function disjoint(a,b) {
    if(!a || !b)return null;
    const key=new Set(a);return !b.some(q=>key.has(q));
  }
  function tauB(a,b) {
    if(!a||!b||a.length!==b.length||a.some(v=>!finite(v))||b.some(v=>!finite(v)))return null;
    let c=0,d=0,ta=0,tb=0;
    for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++){
      const x=compareValue(a[i],a[j]),y=compareValue(b[i],b[j]);
      if(x*y>0)c++;
      else if(x*y<0)d++;
      else if(x===0 && y!==0)ta++;
      else if(x!==0 && y===0)tb++;
    }
    const n=Math.sqrt((c+d+ta)*(c+d+tb));
    return n ? (c-d)/n : null;
  }
  function compareSetup(seriesArray,opts={}) {
    const mode=opts.mode||"shape", areaMode=opts.areaMode||"signed", need=[];
    if(!["shape","diagnostic","absolute"].includes(mode))need.push(tag("compare_mode","未知的排序模式。"));
    if(!["signed","clipped"].includes(areaMode))need.push(tag("area_mode","面积口径应为 signed 或 clipped。"));
    const areaField=areaMode==="clipped"?"clippedArea":"signedArea";
    if(!Array.isArray(seriesArray) || seriesArray.length>LIMITS.traces || seriesArray.length<2){
      need.push(tag("not_enough_series","排序需要 2 至 "+LIMITS.traces+" 条曲线。"));
      return {mode,areaMode,areaField,items:[],need,meta:{shape:[],diagnostic:[],absolute:[]},
        eligibility:{shape:false,diagnostic:false,absolute:false}};
    }
    const items=seriesArray.map((s,i)=>({...(s||{}),id:trim(s?.id)||"S"+(i+1),label:trim(s?.label)||"曲线 "+(i+1)}));
    if(new Set(items.map(s=>s.id)).size!==items.length)
      need.push(tag("duplicate_series_id","曲线 ID 重复，不能区分排序候选；须给每次导入唯一 ID。"));
    if(items.reduce((n,s)=>n+(Array.isArray(s.wavelengths)?s.wavelengths.length:0),0)>LIMITS.cells/2){
      need.push(tag("comparison_limit","选中曲线总点数过多。"));
      return {mode,areaMode,areaField,items:[],need,meta:{shape:[],diagnostic:[],absolute:[]},
        eligibility:{shape:false,diagnostic:false,absolute:false}};
    }
    const meta=comparisonMeta(items);
    const prepared=items.map(s=>prepare(s,opts));
    for(let i=0;i<prepared.length;i++){
      if(!prepared[i].ok)need.push(...prepared[i].issues.map(e=>({...e,id:items[i].id,label:items[i].label})));
    }
    const eligibility={shape:false,diagnostic:false,absolute:false};
    let bounds=null,referenceBounds=null,references=[];
    if(prepared.every(p=>p.ok)) {
      const lo=Math.max(...prepared.map(p=>p.domain.start)),hi=Math.min(...prepared.map(p=>p.domain.end));
      const referenceStart=opts.referenceStart??lo,referenceEnd=opts.referenceEnd??hi;
      const start=opts.start??referenceStart,end=opts.end??referenceEnd;
      bounds={start,end};referenceBounds={start:referenceStart,end:referenceEnd};
      if(!(lo<hi))need.push(tag("no_common_support","曲线没有共同实测波长区间。"));
      else if(!finite(start)||!finite(end)||!finite(referenceStart)||!finite(referenceEnd)
        || !(start<end)||!(referenceStart<referenceEnd))need.push(tag("invalid_window","窗口和参照窗需为递增有限波长。"));
      else if(referenceStart>start || end>referenceEnd)need.push(tag("reference_does_not_contain_window","排序窗口必须落在参考窗口内。"));
      else {
        references=prepared.map((p,i)=>{
          const r=cutTrace(p,referenceStart,referenceEnd);
          if(!r.ok){need.push(...r.issues.map(e=>({...e,id:items[i].id,label:items[i].label,scope:"reference"})));return null;}
          const m=integrate(r.x,r.y);
          if(!m)need.push(tag("arithmetic_overflow","参考窗口积分超出有限数值范围。",{id:items[i].id}));
          return m;
        });
      }
    }
    return {mode,areaMode,areaField,items,prepared,need,meta,eligibility,bounds,referenceBounds,references};
  }
  function compare(seriesArray,opts={}) {
    const s=compareSetup(seriesArray,opts);
    const {mode,areaMode,areaField,items,prepared,need,meta,eligibility,bounds,referenceBounds,references}=s;
    let metricsOk=true, shapeValues=true;
    const results=items.map((r,i)=>{
      const extra=bounds&&referenceBounds?{start:bounds.start,end:bounds.end,
        referenceStart:referenceBounds.start,referenceEnd:referenceBounds.end}:{};
      const a=analyzePrepared(prepared[i],{...opts,...extra,normalize:"none"});
      if(!a.ok || !a.metrics || !references[i])metricsOk=false;
      const ref=references[i]||null;
      const retention=a.metrics&&ref?keepFraction(a.metrics[areaField],ref[areaField],areaMode==="signed"):null;
      if(retention===null)shapeValues=false;
      // Deliberately don't expose an ordered rank in a failed or shape-only run.
      return {id:r.id,label:r.label,analysis:a,reference:ref,value:null,retention};
    });
    if(!metricsOk && !need.length)need.push(tag("unavailable_metrics","至少一条记录的共同窗面积无法计算。"));
    eligibility.shape=metricsOk&&!need.length&&!meta.shape.length&&shapeValues;
    eligibility.diagnostic=metricsOk&&!need.length&&!meta.diagnostic.length;
    if(metricsOk && results.some(r=>r.analysis.metrics[areaField]<0 || r.reference[areaField]<0)){
      meta.absolute.push(tag("negative_integrated_calibrated_signal","校准模式不将负的净积分解释为绝对信号排序；请检查背景及测量范围。"));
    }
    eligibility.absolute=metricsOk&&!need.length&&!meta.absolute.length;
    const reasons=[...need,...(meta[mode]||[])];
    for(const r of results)if(!r.analysis.ok)reasons.push(...r.analysis.issues.map(x=>({...x,id:r.id,label:r.label,scope:"window"})));
    if(mode==="shape" && !shapeValues && !need.length)
      reasons.push(tag("retention_unavailable","选择的积分口径至少有一条非正参考面积/负窗口面积；不删成员后排名。"));
    const allowed=Boolean(eligibility[mode]);
    let ranking=null,referenceRanking=null,leaderChanged=null,nearLeaderChanged=null,tau=null;
    if(allowed){
      for(const r of results)r.value=mode==="shape"?r.retention:r.analysis.metrics[areaField];
      ranking=rank(results.map(({id,label,value})=>({id,label,value})),mode==="shape"?TIE_ABS:0);
      if(mode!=="shape"){
        const as=results.map(({id,label,reference})=>({id,label,value:reference[areaField]}));
        referenceRanking=rank(as);
        leaderChanged=disjoint(referenceRanking.leaders,ranking.leaders);
        nearLeaderChanged=disjoint(referenceRanking.nearLeaders,ranking.nearLeaders);
        tau=tauB(as.map(r=>r.value),results.map(r=>r.value));
      }
    }
    const notes=mode==="shape"?"逐条迹线的参考窗分母不同。留存率排序只描述谱形，不产生参考窗头名或振幅结论。":
      mode==="diagnostic"?"仅在声明的同尺度来源条件内排序作者信号。理想数值窗，不预测真实滤片或样品绝对亮度。":
      "仅比较已声明同尺度校准样品的指定窗口积分。未校准仪器、滤片通量和成像亮度都不是这个排序。";
    return {allowed,reasons,eligibility,eligibilityReasons:meta,mode,areaMode,results,ranking,referenceRanking,
      leaderChanged,nearLeaderChanged,tauB:tau,bounds,referenceBounds,notes,duplicates:findDuplicates(items)};
  }
  function windowSweep(seriesArray,opts={}) {
    const s=compareSetup(seriesArray,opts);
    const {mode,areaMode,areaField,items,prepared,need,meta,bounds,referenceBounds,references}=s;
    const reasons=[...need,...(meta[mode]||[])];
    const refusal=(more=[])=>({allowed:false,reasons:[...reasons,...more],points:[],firstChange:null,firstNearChange:null,
      bounds,referenceBounds,referenceRanking:null,areaMode,mode});
    if(reasons.length||!bounds||!referenceBounds)return refusal();
    const start=opts.sweepStart??bounds.start, end=opts.sweepEnd??Math.min(bounds.end-1,referenceBounds.end-1);
    const step=opts.sweepStep??1;
    if(!finite(start)||!finite(end)||!finite(step)||step<=0||start>end||start<referenceBounds.start||end>=bounds.end){
      return refusal([tag("invalid_sweep","扫窗起点和终点须在共同参考窗内，并低于固定上限；步长须为正。")]);
    }
    const nRatio=(end-start)/step;
    if(!finite(nRatio)||nRatio>=LIMITS.sweepSteps)return refusal([tag("sweep_limit","扫窗候选过多；扩大步长或缩小区间。")]);
    const steps=1+Math.floor(nRatio+1e-10);
    if(steps>LIMITS.sweepSteps)return refusal([tag("sweep_limit","扫窗候选过多；扩大步长或缩小区间。")]);
    const work=steps*prepared.reduce((n,p)=>n+p.x.length,0);
    if(work>LIMITS.sweepWork)return refusal([tag("sweep_work","当前组合的网格工作量超过离线界面上限；增大步长或减少曲线。")]);
    const labels=items.map(r=>[r.id,r.label]);
    const base=references.map(r=>r[areaField]);
    if(mode==="shape"&&base.some(x=>!(x>0)))return refusal([tag("retention_unavailable","至少一条曲线参考面积非正；不做留存率排序。")]);
    if(mode==="absolute"&&base.some(x=>x<0))return refusal([tag("negative_integrated_calibrated_signal","校准模式不排列负的参考窗净积分。")]);
    const referenceRanking=mode==="shape"?null:rank(labels.map(([id,label],i)=>({id,label,value:base[i]})));
    const points=[];
    let firstChange=null,firstNearChange=null;
    for(let j=0;j<steps;j++){
      const lo=j===0?start:Math.min(end,start+j*step);
      if(j&&!(lo>points[j-1].start))return refusal([tag("unresolvable_sweep_step","请求步长小于该坐标的浮点分辨率。")]);
      const entries=[];
      for(let i=0;i<prepared.length;i++){
        const z=cutTrace(prepared[i],lo,bounds.end);
        if(!z.ok)return refusal(z.issues.map(e=>({...e,id:items[i].id})));
        const a=integrate(z.x,z.y);
        if(!a)return refusal([tag("arithmetic_overflow","扫窗积分超出可表示数值。",{id:items[i].id})]);
        const value=mode==="shape"?keepFraction(a[areaField],base[i],areaMode==="signed"):a[areaField];
        if(value===null)return refusal([tag("retention_unavailable","扫窗中出现不可定义留存率的子窗；不跳过该位置。",{id:items[i].id,start:lo})]);
        if(mode==="absolute"&&value<0)return refusal([tag("negative_integrated_calibrated_signal","校准模式不排列负的子窗净积分；不跳过该位置。",{id:items[i].id,start:lo})]);
        entries.push({id:items[i].id,label:items[i].label,value});
      }
      const q=rank(entries,mode==="shape"?TIE_ABS:0), r0=referenceRanking || points[0] || null;
      const changed=r0?disjoint(r0.leaders,q.leaders):false;
      const nearChanged=r0?disjoint(r0.nearLeaders,q.nearLeaders):false;
      if(changed&&firstChange===null)firstChange=lo;
      if(nearChanged&&firstNearChange===null)firstNearChange=lo;
      points.push({start:lo,end:bounds.end,leaders:q.leaders,nearLeaders:q.nearLeaders,entries:q.entries,
        leaderChanged:changed,nearLeaderChanged:nearChanged});
    }
    return {allowed:true,reasons:[],points,firstChange,firstNearChange,referenceRanking,
      compareTo:mode==="shape"?"first_sweep_window":"reference_window",bounds,referenceBounds,mode,areaMode,
      note:"第一个候选网格数值换位，不是物理阈值、误差或置信区间。不向窗口外插值。"};
  }
  function findDuplicates(seriesArray) {
    if(!Array.isArray(seriesArray))return [];
    const hits=new Map(), out=[];
    const buf=new DataView(new ArrayBuffer(8));
    function stamp(x,y,u){
      let h=2166136261;
      const word=n=>{h=Math.imul(h^(n>>>0),16777619)>>>0;};
      for(let i=0;i<u.length;i++)word(u.charCodeAt(i));
      for(let i=0;i<x.length;i++)for(const z of [x[i],y[i]]){
        if(!finite(z)){word(0x7ff80000);word(0);}else{
          buf.setFloat64(0,z===0?0:z);word(buf.getUint32(0));word(buf.getUint32(4));
        }
      }
      return x.length+":"+h;
    }
    for(let i=0;i<seriesArray.length;i++) {
      const r=seriesArray[i]||{}, x=r.wavelengths,y=r.values;
      if(!Array.isArray(x)||!Array.isArray(y)||!x.length||x.length!==y.length)continue;
      const unit=clean(r.metadata?.wavelengthUnit||r.wavelengthUnit||"nm");
      const group=stamp(x,y,unit), id=trim(r.id)||"S"+(i+1);
      const list=hits.get(group)||[];
      const found=list.find(z=>z.unit===unit && x.every((v,j)=>v===z.x[j]&& y[j]===z.y[j]));
      if(found)found.ids.push(id);
      else list.push({unit,x,y,ids:[id]});
      hits.set(group,list);
    }
    for(const list of hits.values())for(const z of list)if(z.ids.length>1)out.push({code:"exact_numeric_duplicate",ids:z.ids,
      reason:"原轴单位、数值顺序及缺失位置完全相同；没有自动去重，不得当作独立实验。"});
    return out;
  }
  return Object.freeze({VERSION,LIMITS,parseDelimited,importMatrix,importDelimited,analyze,transform,window,
    compare,windowSweep,findDuplicates,numeric});
});
