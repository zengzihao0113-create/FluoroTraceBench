/* FluoroTraceBench catalog. Offline; the only links are explicit source references. */
(() => {
  "use strict";
  const DATA_ID = "uvs-catalog-data";
  const VERSION = "catalog-v0.2-subset-1";
  const XLIMIT = 192 * 1024 * 1024;
  const GLIMIT = 48 * 1024 * 1024;
  const ID = /^uvf_[a-f0-9]{22}$/;
  const KEY = /^[A-Z]{14}-[A-Z]{10}-[A-Z]$/;
  const HASH = /^[a-f0-9]{64}$/;
  const HOSTS = new Set([
    "zenodo.org", "doi.org", "creativecommons.org", "api.datacite.org",
    "www.repository.cam.ac.uk", "ndownloader.figshare.com", "api.figshare.com",
    "springernature.figshare.com", "pmc-oa-opendata.s3.amazonaws.com"
  ]);
  const KINDS = ["absorption", "emission", "excitation", "diffuse_reflectance"];
  const TIERS = ["Q0", "Q1", "Q2", "Q3"];
  const TYPES = ["structure", "nominal", "label"];
  const PAGE = 8;
  const LANG = {
    zh: {
      introduction: "内置目录中的作者数值曲线。可按来源和条件筛选；不是独立实验数，也不是亮度排行榜。",
      missing: "此版本未嵌入数据库。你仍可导入本地数值文件。",
      load: "载入内置曲线", loading: "正在从此文件读取离线曲线…", fail: "无法读取离线曲线。请使用本地导入或重新获取未损坏的版本。",
      old: "此浏览器不支持离线 gzip。请换支持 DecompressionStream 的浏览器，或导入本地 CSV。",
      searchType: "查找方式", query: "查找", name: "名称（部分匹配）", smiles: "SMILES（原文精确）",
      key: "InChIKey（全键精确）", id: "光谱 ID（精确）", sourceQuery: "来源、作者或 DOI",
      queryHint: "SMILES 区分大小写，不作标准化或相似性检索。",
      kind: "谱型", solvent: "溶剂", phase: "样态", tier: "元数据级别", identity: "身份依据", source: "来源",
      from: "覆盖自（nm）", to: "覆盖至（nm）", any: "不限", unspecified: "未报告", clear: "清空筛选",
      waveHint: "波段匹配采用横轴覆盖范围相交，不代表峰在此范围内。",
      noMatch: "没有符合这些条件的曲线。", badRange: "请输入正数波长，且起点不得大于终点。",
      absorption: "吸收", emission: "发射", excitation: "激发", diffuse_reflectance: "漫反射",
      structure: "有证据的完整结构键", nominal: "名义结构（不合并）", label: "仅来源内标签",
      Q0: "Q0 · 横轴存疑", Q1: "Q1 · 结构未确认", Q2: "Q2 · 条件不齐", Q3: "Q3 · 条件较全",
      tierHint: "Q3 是本库的完整度级别，不等于有绝对强度、独立验证或跨来源可比性。作者归一化不会被反推。",
      prev: "上一页", next: "下一页", details: "数据出处与条件", add: "加入工作台", rawDownload: "下载 CSV + 出处列", added: "已加入工作台。",
      selectFailed: "未加入：已在工作台或工作台拒绝该谱。",
      axis: "横轴存疑，只可下载留档，本工作台不将它用于图和指标。",
      note: "注记", record: "光谱 ID", medium: "溶剂 / 样态", locator: "文件定位", member: "归档成员",
      rawHash: "上游原件 SHA-256", memberHash: "归档成员 SHA-256", archiveMd5: "归档外包 MD5",
      license: "许可", evidence: "许可依据", citation: "作者署名", landing: "来源记录", original: "上游文件（外部）", paper: "论文", dataset: "数据 DOI",
      nominalSmiles: "名义 SMILES", verifiedSmiles: "有证据的 SMILES", structureEvidence: "结构依据", points: "点",
      author_numeric_export: "作者数值导出", author_numeric_processed: "作者处理后数值",
      glossary: {
        intensity_unit:"作者强度单位",normalization:"源归一化",temperature:"温度",concentration:"浓度",water_fraction:"含水比例",
        excitation_nm:"激发波长（nm）",emission_monitor_nm:"发射监测（nm）",instrument:"仪器",instrument_correction:"仪器修正",
        emission_mode:"发射模式",condition_status:"条件状态",geometry:"测量几何",sample_id:"样品号",sample_preparation:"样品说明",
        pressure_GPa:"压力（GPa）",channel:"通道",raw_intensity_comparability:"强度可比性",qc_flags:"质量标志"
      },
      totals:(n,s,k,fmt)=>fmt(n)+" 条 / "+fmt(s)+" 个来源 / "+fmt(k)+" 个有证据的全键",
      concentration:(p,nm)=>"来源不均衡：最多的来源 "+nm+" 占 "+p+"。",
      q3concentration:(n,m,id)=>"Q3 中 "+n+"/"+m+" 条来自 "+id+"，不能当作互相独立的验证。",
      subset:(n,s)=>"命中 "+n+" 条 / "+s+" 个来源",
      page:(n,m)=>"第 "+n+" / "+m+" 页"
    },
    en: {
      introduction: "Author numerical curves in the bundled index. Filter by source or conditions; counts are not independent experiments or brightness rankings.",
      missing: "No catalog embedded in this build. Local file import is still available.",
      load: "Load embedded curves", loading: "Reading the offline catalog from this file…",
      fail: "Could not read the offline catalog. Rebuild the archive or import local files.",
      old: "This browser lacks offline gzip decompression. Use a browser with DecompressionStream or import a local CSV.",
      searchType: "Search mode", query: "Search", name: "Label (contains)", smiles: "SMILES (exact literal)",
      key: "InChIKey (exact full key)", id: "Spectrum ID (exact)", sourceQuery: "Source, creator or DOI",
      queryHint: "SMILES matching is case-sensitive and literal. No canonicalization or similarity search.",
      kind: "Spectrum type", solvent: "Solvent", phase: "State", tier: "Metadata tier", identity: "Identity evidence", source: "Source",
      from: "Coverage from (nm)", to: "Coverage to (nm)", any: "Any", unspecified: "Not reported", clear: "Reset filters",
      waveHint: "Band filters match overlapping wavelength coverage, not peak location.",
      noMatch: "No matching curves.", badRange: "Use positive wavelengths; the start cannot exceed the end.",
      absorption: "Absorption", emission: "Emission", excitation: "Excitation", diffuse_reflectance: "Diffuse reflectance",
      structure: "Evidenced full structure key", nominal: "Nominal graph (no merging)", label: "Source-local label only",
      Q0: "Q0 · axis uncertain", Q1: "Q1 · structure unresolved", Q2: "Q2 · conditions incomplete", Q3: "Q3 · stronger metadata",
      tierHint: "Q3 describes metadata coverage, not absolute intensity, independent validation, or cross-study comparability. Author normalization is not reversed.",
      prev: "Previous", next: "Next", details: "Provenance and conditions", add: "Add to workbench", rawDownload: "Download CSV + attribution",
      added: "Added to the workbench.", selectFailed: "Not added: already present or rejected by the workbench.",
      axis: "Uncertain axis: download for inspection only; not sent to plotting or analysis.",
      note: "Notes", record: "Spectrum ID", medium: "Solvent / state", locator: "File locator", member: "Archive member",
      rawHash: "Upstream file SHA-256", memberHash: "Archive member SHA-256", archiveMd5: "Original archive MD5",
      license: "License", evidence: "License evidence", citation: "Author attribution", landing: "Source record",
      original: "Upstream file (external)", paper: "Paper", dataset: "Dataset DOI", nominalSmiles: "Nominal SMILES",
      verifiedSmiles: "Evidenced SMILES", structureEvidence: "Structure evidence", points: "points",
      author_numeric_export: "Author numerical export", author_numeric_processed: "Author-processed numbers",
      glossary: {
        intensity_unit:"Author intensity unit",normalization:"Source normalization",temperature:"Temperature",concentration:"Concentration",
        water_fraction:"Water fraction",excitation_nm:"Excitation (nm)",emission_monitor_nm:"Emission monitor (nm)",instrument:"Instrument",
        instrument_correction:"Instrument correction",emission_mode:"Emission mode",condition_status:"Condition status",geometry:"Geometry",
        sample_id:"Sample ID",sample_preparation:"Sample preparation",pressure_GPa:"Pressure (GPa)",channel:"Channel",
        raw_intensity_comparability:"Intensity comparability",qc_flags:"Quality flags"
      },
      totals:(n,s,k,fmt)=>fmt(n)+" curves / "+fmt(s)+" sources / "+fmt(k)+" evidenced full keys",
      concentration:(p,nm)=>"Uneven source coverage: the largest source ("+nm+") supplies "+p+".",
      q3concentration:(n,m,id)=>n+"/"+m+" Q3 rows come from "+id+"; they do not constitute independent validation.",
      subset:(n,s)=>n+" curves / "+s+" sources matched",
      page:(n,m)=>"Page "+n+" / "+m
    }
  };

  function safeUrl(str) {
    try {
      const u = new URL(str);
      if (u.protocol === "https:" && HOSTS.has(u.hostname) && !u.username && !u.password && !u.port) return u.href;
    } catch (_) { /* no unsafe or relative link */ }
    return "";
  }
  const clean = v => String(v ?? "").normalize("NFKC").toLowerCase().trim();
  const avail = v => v !== null && v !== undefined && v !== "" && (!Array.isArray(v) || v.length > 0);
  function display(v) {
    if (Array.isArray(v)) return v.map(display).join(" · ");
    return v !== null && typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
  }

  function validate(d) {
    if (!d || d.version !== VERSION || !HASH.test(d.baselineSha256 || "") || !Array.isArray(d.sources) ||
        !Array.isArray(d.records) || !d.records.length || d.records.length > 20000 || d.sources.length > 1000) throw Error("catalog schema");
    if (d.counts?.traces !== d.records.length || d.counts?.sources !== d.sources.length) throw Error("catalog inventory");
    const sn = new Array(d.sources.length).fill(0);
    const names = new Set(), seen = new Set();
    for (const s of d.sources) {
      if (!s || !s.id || !s.title || !s.authors || names.has(s.id) || s.license !== "CC-BY-4.0" ||
          s.licenseUrl !== "https://creativecommons.org/licenses/by/4.0/" ||
          ![s.sourceUrl,s.licenseUrl,s.evidenceUrl].every(safeUrl) || !HASH.test(s.evidenceSha256 || "")) throw Error("source provenance");
      names.add(s.id);
    }
    let n = 0;
    for (const r of d.records) {
      if (!r || !ID.test(r.id || "") || seen.has(r.id) || !r.label || !KINDS.includes(r.kind) || !TIERS.includes(r.tier) ||
          !TYPES.includes(r.identity) || !Number.isInteger(r.source) || !d.sources[r.source] ||
          !Array.isArray(r.x) || !Array.isArray(r.y) || !r.x.length || r.x.length !== r.y.length || r.x.length > 100000 ||
          !Array.isArray(r.span) || r.span.length !== 2 || !r.locator || !safeUrl(r.dataUrl) || !HASH.test(r.rawSha256 || "")) throw Error("curve provenance");
      if (r.identity === "structure" ? !(KEY.test(r.key || "") && r.smiles) : avail(r.key)) throw Error("structure identity gate");
      let lo=Infinity,hi=-Infinity;
      for (let i=0; i<r.x.length; i++) {
        if (!Number.isFinite(r.x[i]) || r.x[i]<=0 || !Number.isFinite(r.y[i])) throw Error("invalid point");
        lo=Math.min(lo,r.x[i]); hi=Math.max(hi,r.x[i]);
      }
      if (r.span[0] !== lo || r.span[1] !== hi) throw Error("invalid wavelength extent");
      n += r.x.length; sn[r.source]++; seen.add(r.id);
    }
    if (n !== d.counts?.points || d.sources.some((s,i)=>s.traceCount !== sn[i])) throw Error("catalog counts");
    return d;
  }
  function decodeBase64(content) {
    const base=content.trim();
    if (!base.length || base.length%4 || base.length > Math.ceil(GLIMIT/3)*4) throw Error("gzip size");
    const n=base.length/4*3 - (base.endsWith("==")?2:base.endsWith("=")?1:0);
    const a=new Uint8Array(n);
    let off=0;
    for (let k=0;k<base.length;k+=32768) {
      const b=atob(base.slice(k,k+32768));
      for (let j=0;j<b.length;j++) a[off++]=b.charCodeAt(j);
    }
    return a;
  }
  async function readEmbedded(script) {
    if (typeof globalThis.DecompressionStream !== "function") throw Error("unsupported");
    if (!script || script.getAttribute("type") !== "application/octet-stream") throw Error("missing payload");
    const bytes=decodeBase64(script.textContent || "");
    const pipe=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
    const decoder=new TextDecoder("utf-8",{fatal:true});
    let size=0;
    const text=[];
    try {
      for (;;) {
        const {done,value}=await pipe.read();
        if (done) break;
        size+=value.byteLength;
        if (size>XLIMIT) { await pipe.cancel(); throw Error("catalog expanded size"); }
        text.push(decoder.decode(value,{stream:true}));
      }
      text.push(decoder.decode());
    } finally { pipe.releaseLock(); }
    return validate(JSON.parse(text.join("")));
  }

  function checkBand(opts) {
    const lo=opts.from === "" || opts.from == null ? -Infinity : Number(opts.from);
    const hi=opts.to === "" || opts.to == null ? Infinity : Number(opts.to);
    if ((lo !== -Infinity && (!Number.isFinite(lo) || lo<=0)) ||
        (hi !== Infinity && (!Number.isFinite(hi) || hi<=0)) || lo>hi) return null;
    return [lo,hi];
  }
  function search(d, opts={}) {
    const band=checkBand(opts);
    if (!band) return [];
    const query=String(opts.q || "").trim();
    const text=clean(query);
    return d.records.filter(r => {
      if (opts.kind && r.kind!==opts.kind || opts.tier && r.tier!==opts.tier || opts.identity && r.identity!==opts.identity) return false;
      if (opts.solvent && r.solvent!==(opts.solvent==="!missing"?"":opts.solvent)) return false;
      if (opts.phase && r.phase!==(opts.phase==="!missing"?"":opts.phase)) return false;
      if (opts.source && d.sources[r.source].id!==opts.source) return false;
      if (r.span[1] < band[0] || r.span[0] > band[1]) return false;
      if (!query) return true;
      switch (opts.mode) {
        case "smiles": return r.smiles === query;
        case "key": return Boolean(r.key) && KEY.test(query.toUpperCase()) && r.key===query.toUpperCase();
        case "id": return r.id === text;
        case "sourceQuery": {
          const s=d.sources[r.source];
          return clean([s.id,s.title,s.authors,s.paperDoi,s.datasetDoi].join(" ")).includes(text);
        }
        default: return clean(r.label).includes(text);
      }
    });
  }
  function tierConcentration(d,tier) {
    const groups=new Map();let total=0;
    for (const r of d.records) if (r.tier===tier) {
      total++;groups.set(r.source,(groups.get(r.source)||0)+1);
    }
    const ranked=[...groups.entries()].sort((a,b)=>b[1]-a[1]||a[0]-b[0]);
    return ranked.length ? {id:d.sources[ranked[0][0]].id,curves:ranked[0][1],total} : null;
  }
  function makeTrace(d,r) {
    if (r.tier === "Q0") throw Error("uncertain axis");
    const s=d.sources[r.source];
    const tail=[r.solvent || r.phase, r.details?.temperature, r.details?.concentration].filter(avail).join(" / ");
    const meta={...(r.details||{}),
      catalogOwn:true, origin:"embedded_catalog", wavelengthUnit:"nm", wavelength_unit:"nm",
      kind:r.kind, sourceFamily:s.id, source_family:s.id, sourceGroup:s.id,
      source_title:s.title, source_authors:s.authors, sourceUrl:s.sourceUrl, source_url:s.sourceUrl,
      paper_doi:s.paperDoi, dataset_doi:s.datasetDoi, license:s.license, license_url:s.licenseUrl,
      license_evidence:s.evidenceUrl, license_evidence_sha256:s.evidenceSha256, data_url:r.dataUrl, locator:r.locator,
      original_spectrum_id:r.id, raw_sha256:r.rawSha256, raw_sha256_scope:r.rawHashScope,
      trace_sha256_nm_y:r.traceSha256, data_level:r.dataLevel, qc_tier:r.tier, identity:r.identity,
      compound_name:r.label, smiles:r.smiles, inchikey:r.key, phase:r.phase, solvent:r.solvent,
      intensityUnit:r.details?.intensity_unit ?? "", excitationNm:r.details?.excitation_nm ?? null, attributionNote:d.attributionNote};
    if (r.member) Object.assign(meta,{archive_member:r.member, archive_sha256:r.archiveSha256, archive_publisher_md5:r.archivePublisherMd5});
    return {id:r.id,label:r.label+(tail?" · "+tail:""), kind:r.kind,wavelengths:r.x.slice(),values:r.y.slice(), metadata:meta};
  }
  function csvCell(v) {
    if (typeof v === "number") return Object.is(v,-0)?"-0":String(v);
    let t=String(v ?? "");
    // Retain text as text in spreadsheet programs; no formula evaluation on metadata.
    if (/^[\x00-\x20]*[=+\-@]/.test(t) || /^[\t\r\n]/.test(t)) t="'"+t;
    return '"'+t.replace(/"/g,'""')+'"';
  }
  function exportCsv(d,r) {
    const s=d.sources[r.source];
    const keys=["wavelength","intensity","series","wavelength_unit","spectrum_id","compound_name","kind","source_title","original_creators","paper_doi","dataset_doi",
      "source_url","upstream_file_url","license","license_url","license_evidence_url","license_evidence_sha256","file_locator","archive_member","raw_sha256","raw_sha256_scope",
      "source_trace_sha256","notation","intensity_unit","solvent","phase","concentration","temperature","excitation_nm","qc_tier","identity_class"];
    const a=[r.id,"nm",r.id,r.label,r.kind,s.title,s.authors,s.paperDoi,s.datasetDoi,s.sourceUrl,r.dataUrl,s.license,s.licenseUrl,s.evidenceUrl,s.evidenceSha256,
      r.locator,r.member,r.rawSha256,r.rawHashScope,r.traceSha256,d.attributionNote,r.details?.intensity_unit,r.solvent,r.phase,r.details?.concentration,
      r.details?.temperature,r.details?.excitation_nm,r.tier,r.identity].map(csvCell).join(",");
    const lines=[keys.join(",")];
    for (let i=0;i<r.x.length;i++) lines.push(csvCell(r.x[i])+","+csvCell(r.y[i])+","+a);
    return lines.join("\r\n")+"\r\n";
  }
  function saveCsv(document,d,r) {
    const doc=new Blob([exportCsv(d,r)],{type:"text/csv;charset=utf-8"});
    const url=URL.createObjectURL(doc);
    const a=document.createElement("a");a.href=url;a.download=r.id+".csv";
    a.hidden=true;document.body.appendChild(a);
    a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  function mount(root,onSelect=()=>false) {
    const doc=root?.ownerDocument;
    if (!doc) throw Error("catalog mount root missing");
    const state={mode:"name",q:"",kind:"",phase:"",solvent:"",tier:"",identity:"",source:"",from:"",to:""};
    let dict, data=null, q3=null, results, live, filterBox, loadButton, pending=null, loadState="", page=0, destroyed=false, timer, lang;
    const getLang=() => String(doc.documentElement.lang || "zh").toLowerCase().startsWith("en") ? "en" : "zh";
    const fmt=n=>new Intl.NumberFormat(lang).format(n);
    const t=s=>dict[s] || s;
    const el=(tag,text,cls) => {
      const node=doc.createElement(tag);
      if (text!=null) node.textContent=String(text);
      if (cls) node.className=cls;
      return node;
    };
    const say=s=>{if (live) live.textContent=s;};
    function action(text,body) {
      const b=el("button",text,"secondary");b.type="button";
      b.addEventListener("click",body);
      return b;
    }
    function link(u,text) {
      const safe=safeUrl(u);
      if (!safe) return null;
      const a=el("a",text);
      a.href=safe;a.target="_blank";a.rel="noopener noreferrer";a.referrerPolicy="no-referrer";
      return a;
    }
    function val(dt,k,v) {
      if (!avail(v)) return;
      dt.append(el("dt",k),el("dd",display(v)));
    }
    function addLink(dest,url,label) {
      const node=link(url,label);
      if (node) dest.append(node);
    }
    function line(r) {
      const src=data.sources[r.source], d=r.details||{};
      const article=el("article",null,"catalog-result");
      article.dataset.spectrumId=r.id;
      const title=el("strong",r.label);
      const units=(r.span[0]+"–"+r.span[1]+" nm");
      const desc=[t(r.kind),units,t(r.tier),r.solvent||t("unspecified"),r.phase].filter(Boolean).join(" · ");
      const meta=[t(r.identity),t(r.dataLevel),fmt(r.x.length)+" "+t("points"),src.id].join(" · ");
      article.append(title,el("p",desc,"mini"),el("p",meta,"mini muted"));
      const acts=el("div",null,"catalog-buttons button-row");
      if (r.tier !== "Q0") {
        const b=action(t("add"),()=>{
          try {
            const result=onSelect(makeTrace(data,r));
            if (result && typeof result.then==="function") result.then(x=>say(t(x===false?"selectFailed":"added")),()=>say(t("selectFailed")));
            else say(t(result===false?"selectFailed":"added"));
          } catch (_) { say(t("selectFailed")); }
        });
        b.dataset.catalogAction="add";acts.append(b);
      } else article.append(el("p",t("axis"),"mini catalog-warning"));
      const dl=action(t("rawDownload"),()=>saveCsv(doc,data,r));dl.dataset.catalogAction="download";
      acts.append(dl);article.append(acts);
      const dd=el("details",null,"catalog-record-detail");
      const summary=el("summary",t("details"));
      dd.append(summary);
      // Keep long string fields out of the initial result list.
      let populated=false;
      dd.addEventListener("toggle",()=>{
        if (!dd.open || populated) return;
        populated=true;
        const l=el("div",null,"catalog-links");
        addLink(l,src.sourceUrl,t("landing"));
        addLink(l,r.dataUrl,t("original"));
        if (src.paperDoi) addLink(l,"https://doi.org/"+src.paperDoi,t("paper"));
        if (src.datasetDoi) addLink(l,"https://doi.org/"+src.datasetDoi,t("dataset"));
        addLink(l,src.licenseUrl,t("license")+": "+src.license);
        addLink(l,src.evidenceUrl,t("evidence"));
        const fields=el("dl",null,"catalog-fields");
        val(fields,t("record"),r.id);
        val(fields,t("citation"),src.authors+". "+src.title+".");
        val(fields,t("locator"),r.sourceRaw+" · "+r.locator);
        val(fields,t("member"),r.member);
        val(fields,t(r.rawHashScope==="archive_member"?"memberHash":"rawHash"),r.rawSha256);
        val(fields,t("archiveMd5"),r.archivePublisherMd5);
        val(fields,t("evidence")+" SHA-256",src.evidenceSha256);
        if (r.smiles) val(fields,t(r.identity==="structure"?"verifiedSmiles":"nominalSmiles"),r.smiles);
        val(fields,"InChIKey",r.key);
        val(fields,t("structureEvidence"),d.structure_evidence);
        for (const [k,title] of Object.entries(dict.glossary)) val(fields,title,d[k]);
        val(fields,t("note"),d.notes);
        dd.append(l,fields,el("p",data.attributionNote,"mini muted"));
      });
      article.append(dd);
      return article;
    }
    function drawResults() {
      if (!data || !results) return;
      results.replaceChildren();
      if (!checkBand(state)) {
        results.append(el("p",t("badRange"),"catalog-warning"));
        return;
      }
      const hit=search(data,state);
      const groups=new Set(hit.map(r=>r.source));
      results.append(el("p",dict.subset(fmt(hit.length),fmt(groups.size)),"catalog-hit mini"));
      if (!hit.length) {results.append(el("p",t("noMatch")));return;}
      const n=Math.ceil(hit.length/PAGE);
      page=Math.min(page,n-1);
      const pagebar=el("div",null,"catalog-pagination button-row");
      const back=action(t("prev"),()=>{if(page>0){page--;drawResults();}});
      const more=action(t("next"),()=>{if(page<n-1){page++;drawResults();}});
      back.disabled=page===0;more.disabled=page+1>=n;
      pagebar.append(back,el("span",dict.page(page+1,n),"mini"),more);
      const box=el("div",null,"catalog-result-list");
      for (const r of hit.slice(page*PAGE,(page+1)*PAGE)) box.append(line(r));
      results.append(pagebar,box);
    }
    function delayed() {
      if(timer) clearTimeout(timer);
      page=0;timer=setTimeout(drawResults,90);
    }
    function selector(form,k,choices) {
      const label=el("label",null,"catalog-control");
      const span=el("span",t(k==="mode"?"searchType":k));
      const s=el("select");s.name=k;s.dataset.catalogFilter=k;
      for (const [v,name] of choices) {
        const op=el("option",name);op.value=v;s.append(op);
      }
      s.value=state[k];s.addEventListener("change",()=>{state[k]=s.value;delayed();});
      label.append(span,s);form.append(label);
    }
    function textBox(form,k) {
      const label=el("label",null,"catalog-control");
      const inp=el("input");inp.type=k==="q"?"search":"number";inp.autocomplete="off";inp.dataset.catalogFilter=k;inp.name=k;inp.value=state[k];
      if (k!=="q") {inp.min="0";inp.step="any";inp.inputMode="decimal";}
      inp.addEventListener("input",()=>{state[k]=inp.value;delayed();});
      label.append(el("span",t(k==="q"?"query":k)),inp);form.append(label);
    }
    function optionsFor(key) {
      const v=[...new Set(data.records.map(r=>r[key] || ""))].sort((a,b)=>a.localeCompare(b));
      return [["",t("any")],...v.map(x=>[x||"!missing",x||t("unspecified")])];
    }
    function paint() {
      if (destroyed) return;
      lang=getLang();dict=LANG[lang];root.replaceChildren();
      root.append(el("p",t("introduction"),"mini catalog-intro"));
      live=el("p",null,"mini catalog-live");live.setAttribute("role","status");live.setAttribute("aria-live","polite");
      if (!data) {
        const script=doc.getElementById(DATA_ID);
        if (!script) {root.append(el("p",t("missing"),"mini"));return;}
        if (typeof globalThis.DecompressionStream!=="function") {root.append(el("p",t("old"),"mini"));return;}
        loadButton=action(t("load"),()=>{open();});loadButton.dataset.catalogAction="load";
        loadButton.disabled=loadState==="loading";
        root.append(loadButton,live);
        if (loadState) say(t(loadState));
        return;
      }
      const c=data.counts;
      const pct=new Intl.NumberFormat(lang,{style:"percent",maximumFractionDigits:1}).format((c.largestSource?.curves || 0)/c.traces);
      root.append(el("p",dict.totals(c.traces,c.sources,c.verifiedStructureKeys,fmt),"catalog-totals"),
                  el("p",dict.concentration(pct,c.largestSource?.id || "—"),"mini muted"));
      if (q3) root.append(el("p",dict.q3concentration(fmt(q3.curves),fmt(q3.total),q3.id),"mini muted catalog-q3-concentration"));
      filterBox=el("form",null,"catalog-filters");
      filterBox.addEventListener("submit",e=>{e.preventDefault();page=0;drawResults();});
      selector(filterBox,"mode",["name","smiles","key","id","sourceQuery"].map(x=>[x,t(x)]));
      textBox(filterBox,"q");
      const pick=(k,a)=>selector(filterBox,k,[["",t("any")],...a.map(x=>[x,t(x)])]);
      pick("kind",KINDS);pick("tier",TIERS);pick("identity",TYPES);
      selector(filterBox,"solvent",optionsFor("solvent"));selector(filterBox,"phase",optionsFor("phase"));
      selector(filterBox,"source",[["",t("any")],...data.sources.map(s=>[s.id,s.id+" ("+fmt(s.traceCount)+")"])]);
      textBox(filterBox,"from");textBox(filterBox,"to");
      filterBox.append(action(t("clear"),()=>{
        for (const k of Object.keys(state)) state[k]=k==="mode"?"name":"";
        page=0;paint();
      }));
      results=el("div",null,"catalog-results");
      results.setAttribute("aria-live","polite");
      const help=el("details",null,"catalog-search-help");
      help.append(el("summary",lang==="en"?"How filtering works":"筛选说明"),el("p",t("queryHint"),"mini"),
          el("p",t("waveHint"),"mini"),el("p",t("tierHint"),"mini"));
      root.append(filterBox,help,live,results);
      drawResults();
    }
    async function open() {
      if (destroyed) return null;
      if (data) return data;
      if (pending) return pending;
      const script=doc.getElementById(DATA_ID);
      if (!script || typeof globalThis.DecompressionStream!=="function") return null;
      loadState="loading";paint();
      pending=(async()=>{
        try {
          data=await readEmbedded(script); q3=tierConcentration(data,"Q3"); loadState="";paint();
          return data;
        } catch (_) {
          loadState="fail";paint();
          return null;
        } finally { pending=null; }
      })();
      return pending;
    }
    function windowPaint(e) { if (e.target === doc.defaultView) paint(); }
    function unmount() {
      destroyed=true;
      if (timer) clearTimeout(timer);
      doc.removeEventListener("spectral:language",paint);
      doc.defaultView?.removeEventListener("spectral:language",windowPaint);
      root.replaceChildren();
    }
    // The parent emits a bubbling language event; a non-bubbling document event also works.
    doc.addEventListener("spectral:language",paint);
    doc.defaultView?.addEventListener("spectral:language",windowPaint);
    paint();
    return { open,unmount };
  }

  globalThis.UVSpectralCatalog=Object.freeze({
    version:VERSION, mount, readEmbedded, validate, search, tierConcentration, makeTrace, exportCsv, safeUrl
  });
})();
