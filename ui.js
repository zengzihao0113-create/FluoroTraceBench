/* FluoroTraceBench / 谱迹工作台. Local only: DOM + Engine, no network. */
(function () {
  "use strict";
  const VERSION = "0.1.0-rc.3";
  const MAX_SESSION_TRACES=128, MAX_SESSION_POINTS=500000, MAX_FILES=40, MAX_SWEEP_WINDOWS=600, MAX_SWEEP_WORK=4500000;
  const E = globalThis.Engine;
  const $ = (id) => document.getElementById(id);
  const ns = "http://www.w3.org/2000/svg";
  const palettes = ["#096d68", "#3656a3", "#ac4d12", "#8b3c84", "#2e7945", "#b13449", "#6958af", "#816422", "#005e80", "#602f60", "#4c724b"];
  const T = {
    undoRemove:["撤销移除","Undo removal"],
    encodingError:["无法无损读取文本。请另存为 UTF-8 或带 BOM 的 UTF-16 再导入。","Cannot decode without loss. Save as UTF-8 or UTF-16 with BOM, then retry."],
    calibrationEvidence:["响应校准依据","Response calibration evidence"],
    starterEmpty:["载入 BPBBT 示例，在「比较口径」选择「同设置原表信号」，把起点从 890 调到 1000 nm，观察哪条曲线排第一。","Load the published BPBBT example. Choose Matched source signal, then move the start from 890 to 1000 nm. Which trace leads?"],
    brandTag:["FLUOROTRACEBENCH · 0.1.0-RC.3","谱迹工作台 · 0.1.0-RC.3"],
    title:["谱迹工作台","FluoroTraceBench"], tagline:["查看原始曲线，检查测量窗口对发射光谱的影响。","Inspect numeric spectra and check how the observation window affects them."],
    offline:["完全离线","Offline"], sourceRegion:["谱图来源","Spectral sources"], importTitle:["导入数值光谱","Import numeric spectra"], chooseFiles:["选择文件","Choose files"],
    dropHelp:["或拖入一个或多个文件","or drop one or more files"], formatTitle:["文件怎么排？","File format"],
    formatHelp:["第一列放波长，后续每列是一条光谱；长表请用 wavelength、intensity、series。支持 nm、µm、Å，未标时按 nm 预览并提示核实。XLSX 公式不执行。","Use wavelength in the first column and one spectrum per remaining column. For long tables use wavelength, intensity and series. Supported units are nm, µm and Å; an unlabeled axis is previewed as nm with a warning. XLSX formulas are not executed."],
    templateCsv:["下载 CSV 模板（合成数据）","Download CSV template (synthetic)"], importPrivacy:["文件仅在当前页面处理，不会上传。","Files stay in this page; nothing is uploaded."],
    catalogTitle:["打开内置真实光谱","Open the built-in spectra"], importIssues:["导入提醒","Import warnings"],
    loadDemo:["载入真实示例 BPBBT","Load the real BPBBT example"], spectraTitle:["曲线","Traces"], toggleHint:["勾选的曲线用于作图和分析。","Checked traces are plotted and analyzed."],
    toggleAll:["全选 / 取消","Select all / none"], clearAll:["清空","Clear"], graphTitle:["光谱与分析窗口","Spectra and analysis window"],
    graphHint:["拖动橙色边界调整分析窗；拖动背景平移，滚轮缩放。","Drag the orange edges to adjust the window. Drag the plot to pan; scroll to zoom."],
    viewTools:["缩放和平移","Zoom and pan"], panLeft:["左移","Pan left"], panRight:["右移","Pan right"], zoomIn:["放大","Zoom in"], zoomOut:["缩小","Zoom out"], resetView:["复位视图","Reset view"],
    emptyHead:["还没有选择曲线","No traces selected"], emptyText:["导入文件、载入示例或从内置库选一条谱。","Import a file, load the example, or select a spectrum from the catalog."],
    emptyCatalog:["浏览内置光谱","Browse catalog"], emptyTraces:["暂无曲线","No traces"],
    windowStart:["窗口起点（nm）","Window start (nm)"], windowEnd:["窗口终点（nm）","Window end (nm)"],
    normMode:["绘图纵轴","Plot vertical axis"], obsScale:["原表强度（不等于亮度）","Source values (not brightness)"], peakScale:["各曲线峰值归一","Normalize each peak"], areaScale:["各曲线面积归一","Normalize each area"],
    negativeMode:["主要面积口径","Area convention"], signedOption:["保留负值","Signed (keep negatives)"], clippedOption:["负值截零","Clip negative values at zero"], resetWindow:["窗口设为共同范围","Window to common range"],
    metricsTitle:["窗口指标","Window metrics"], metricsHint:["指标计算使用原表数值，与绘图归一设置分开。","Metrics use source values, separate from plot normalization."],
    compareMode:["比较口径","Comparison mode"], compareShape:["各曲线保留比例","Per-trace retention"], compareSource:["同设置原表信号（需证据）","Matched source signal (evidence required)"], compareCal:["已校准共尺度（需证据）","Shared calibrated scale (evidence required)"],
    traceCol:["曲线","Trace"], peakCol:["峰位（nm）","Peak (nm)"], fwhmCol:["半峰宽（nm）","FWHM (nm)"], signedCol:["带符号面积","Signed area"], clippedCol:["负值截零面积","Zero-clipped area"], retainedCol:["保留比例","Retained"], qcCol:["覆盖与状态","Coverage and status"],
    sweepTitle:["窗口扫描","Window sweep"], sweepHint:["以共同实测范围作参考，逐步移动一侧边界；不外推。","Move one edge in steps against the common observed range; no extrapolation."],
    sweepEdge:["移动边界","Moving edge"], sweepLeft:["左边界向右","Move left edge right"], sweepRight:["右边界向左","Move right edge left"], sweepStep:["步长（nm）","Step (nm)"],
    runSweep:["运行扫描","Run sweep"], saveSweep:["导出扫描 CSV","Export sweep CSV"], exportTitle:["导出结果","Export results"], downloadSvg:["图表 SVG","Plot SVG"], downloadPng:["图表 PNG","Plot PNG"], downloadCsv:["指标 CSV","Metrics CSV"], downloadJson:["参数与证据 JSON","Parameters and evidence JSON"],
    methodTitle:["方法和使用边界","Method and limitations"],
    methodHelp:["窗口内面积采用梯形积分；只在已有实测区间内对边界线性插值，不外推、不跨大缺口，不拟合基线。方窗模拟不是实际滤光片或设备实测。各曲线独自归一、不同仪器响应或未知倍率，均不能支持跨材料绝对亮度排序。","Use trapezoidal integration, interpolating only window boundaries inside measured intervals. Do not extrapolate, bridge large gaps, or fit a baseline. A square window is not a measured filter or instrument. Per-trace normalization, varying instrument response or unknown scaling do not support absolute material brightness ranks."],
    footer:["数据仅在此页面内处理。刷新页面会清除会话内容；请先导出所需结果。","Data are processed in this page only. Reloading clears the session; export what you need first."],
    metadataCaption:["样品与测量证据","Sample and measurement evidence"], close:["关闭","Close"], cancel:["取消","Cancel"], saveMeta:["保存元数据","Save metadata"],
    verifyAxis:["我已对照原表确认波长单位。","I checked the wavelength unit against the original data."],
    metaHint:["仅填写可追溯的字段，空白代表未知。尺度证据应包含出版位置或你的测量记录。","Enter only traceable details; leave unknowns blank. For scale evidence, cite the publication locator or your measurement log."],
    clearTitle:["清空本次会话？","Clear this session?"], clearDetail:["已载入的曲线和本次分析设置会清空。本地文件不受影响。","Loaded traces and analysis settings will be cleared. Your local files are unchanged."],
    addUnit:["波长未声明单位，暂按 nm 预览。请到元数据中核实。","Wavelength unit was not stated. Preview assumes nm; verify it in metadata."],
    energyAxis:["表头疑似能量或波数，而非波长；未擅自换轴。","The axis appears to be energy or wavenumber rather than wavelength. It was not silently converted."],
    skippedData:["没有可导入的数值列。","No usable numeric columns."], errorType:["不支持该类型。","Unsupported file type."], tooLarge:["文件超过 32 MiB，未打开。","File exceeds 32 MiB and was not opened."],
    skipped:["跳过","Skipped"], imported:["已加入","Added"], traces:["条曲线","traces"],
    reading:["正在读入文件…","Reading files…"], invalidInput:["窗口起点和终点必须是有效数字，且起点小于终点。","Enter finite numeric bounds with start before end."],
    common:["共同实测范围","Common observed range"], noneCommon:["选中的曲线没有共同实测波长范围。","Selected traces have no common observed wavelength range."],
    pendingLabel:["未知","Unknown"], adhocSource:["本地导入","Local import"], datasetSource:["内置数据","Built-in data"], meta:["元数据","Metadata"], remove:["移除曲线","Remove trace"], imageLabel:["发射或吸收等数值光谱图","Plot of numeric spectra"],
    xAxis:["波长（nm）","Wavelength (nm)"], windowAxis:["分析窗","Analysis window"], noNorm:["未绘制无法归一或无有效覆盖的曲线。","Traces without valid normalization or coverage were not plotted."],
    noBrightness:["绝对亮度排序不支持。","Absolute brightness ranking is not supported."],
    rawBlocked:["原表强度比较已阻止：未知或各自归一的强度尺度，不能当作绝对排名。","Source-intensity comparison is blocked: an unknown or independently normalized scale cannot support absolute ranks."],
    coreBlocked:["未满足所选比较的条件。","The requested comparison is not supported."],
    supportedShape:["只比较同一条谱的面积保留比例；比例顺序不是亮度顺序。","Compare how much area each spectrum retains. Retention order is not brightness order."],
    supportedRaw:["只比较有证据的同设置原表信号，不证明发光效率或真实仪器表现。","Compare documented, matched source signal only. This does not prove emission efficiency or real instrument performance."],
    supportedCal:["只比较已说明的校准信号。本工具不将其解释为材料绝对亮度。","Compare the documented calibrated signal only; this is not material absolute brightness."],
    leaders:["当前窗口最高","Window leaders"], change:["与参考窗的最高候选相比","Compared with the reference-window leaders"], changed:["无交集","Disjoint"], stable:["有交集","Overlap"],
    incomplete:["无结果","Unavailable"], coverage:["覆盖","Coverage"], fwhmMissing:["半峰宽不可求","FWHM unavailable"], qualified:["可计算","Computed"],
    tooFewSweep:["仅一条曲线：给出保留比例，不排序。","One trace: report retention, not ranks."],
    sweepLimit:["扫描限定为 600 个窗口且总点数 × 窗口数不超过 450 万。请增大步长或减少曲线。","A sweep is limited to 600 windows and 4.5 million point-window combinations. Increase the step or select fewer traces."], sweepInvalid:["请用正数步长，并选择有共同范围的曲线。","Enter a positive step and select traces with common coverage."],
    sweepBlocked:["比较不成立；扫描可查看单谱保留比例，不给跨谱排名。","Comparison not supported. Per-trace retention may be shown without cross-trace ranks."],
    sweepResults:["个窗口。参考区间：","windows. Reference interval:"], sweepRunning:["正在计算…","Calculating…"],
    cancelSweep:["停止扫描","Cancel sweep"], sweepCanceled:["已停止。未导出不完整扫描。","Canceled. An incomplete sweep was not exported."],
    sweepUnresolved:["较早的网格位置有不可判定窗口，不能确定首次换位。","An earlier grid window was not evaluable, so the first change cannot be established."],
    firstNominal:["首次无交集的最高集合（名义排名）","First disjoint leader set (nominal)"], firstNear:["把距第一名 1% 以内也视为近并列时","When values within 1% of the leader count as near ties"],
    noBaseline:["无额外基线拟合或校正","No additional baseline correction"], denominator:["绘图归一分母","Plot normalization denominator"],
    reportMeta:["方窗模拟；数据与处理条件见参数 JSON。","Square-window simulation; see parameters JSON for data provenance and settings."],
    exportFinished:["已生成下载：","Download prepared:"], exportFailed:["导出失败：","Export failed:"],
    localMetaSource:["本地源","Local source"], scaleBasis:["强度尺度","Intensity scale"], scaleUnknown:["未知 / 未经核实","Unknown / unverified"], scaleIndependent:["由作者逐条归一","Individually normalized by source"],
    scaleShared:["作者明确同尺度","Author documents shared scale"], scaleCal:["共校准尺度","Shared calibrated scale"],
    kind:["光谱类型","Spectrum type"], emitted:["发射","Emission"], absorbed:["吸收","Absorption"], excited:["激发","Excitation"],
    unit:["原始波长单位","Source wavelength unit"], quantityUnit:["强度单位","Intensity unit"], material:["样品或分子","Sample or molecule"],
    phase:["形态 / 聚集状态","Phase / aggregation state"], solvent:["溶剂","Solvent"], concentration:["浓度及单位","Concentration and unit"], temperature:["温度及单位","Temperature and unit"],
    excitation:["激发（nm）","Excitation (nm)"], instrument:["仪器","Instrument"], geometry:["采集几何","Collection geometry"], response:["响应校正","Response correction"], citation:["来源 DOI / 记录","Source DOI / record"],
    sourceGroup:["来源分组（匹配组同名）","Source group (identical for matched traces)"], settingsGroup:["仪器与配置分组（匹配组同名）","Instrument and settings group (identical for matched traces)"],
    scaleEvidence:["共尺度证据","Shared-scale evidence"], noCatalog:["此构建没有内置库。可用 BPBBT 真实示例或导入文件。","The catalog is not embedded in this build. Load the real BPBBT example or import a file."],
    demoMissing:["示例组件未载入。","The example component is not loaded."], duplicateDemo:["BPBBT 示例已载入。","The BPBBT example is already loaded."],
    recognizedRows:["已有表头识别","Header recognized"], scanNoEval:["无有效扫描窗口。","No valid sweep windows."], capTraces:["本页最多保留 128 条曲线或 50 万个点。移除不需要的曲线后再导入。","This page can hold up to 128 traces or 500,000 points. Remove unneeded traces before importing more."],
    tooManyFiles:["每批最多 40 个文件，其余未读取。请分批导入。","Each batch is limited to 40 files. Remaining files were not read; import them separately."],
    catalogQ0:["目录导出的 Q0 曲线仅供核查，不参与计算。请先和原始数据核对波长轴。","Catalog Q0 traces are for inspection only. Verify the wavelength axis against the source before analysis."],
    incompatibleY:["混合强度单位时仅宜检查覆盖；勿横比高度。","Mixed intensity units: inspect coverage, not relative height."],
    readyCount:["已选","Selected"], noEngine:["分析组件未加载；请用完整的离线 HTML。","The analysis component is missing. Open the complete offline HTML."],
    metricsNotSpectra:["这是指标或扫描导出表，不是原始光谱，未导入。","This is a metrics or sweep report, not raw spectra. It was not imported."],
    perTraceOnly:["可逐条查看保留比例；缺少同设置证据，不跨曲线排名。","Per-trace retention is available; there is no cross-trace ranking without matched-settings evidence."],
    gain:["探测器增益 / 设置","Detector gain / settings"], exposureMs:["积分时间或曝光（ms）","Integration time or exposure (ms)"], sampleBasis:["共尺度样品基准","Shared-scale sample basis"],
    reasonUnconfirmed:["量纲或条件未匹配","Units or conditions are unmatched"], warningDetail:["详情见导出 JSON。","See exported JSON for more details."],
    areaUnavailable:["所选窗口无法积分","The selected window cannot be integrated"], previewGap:["预览断线不代表补点；重复、缺测或跨缺口由数值引擎拒算。","Preview lines do not fill gaps. Repeated, missing or widely spaced points may invalidate metrics."]
  };
  const state = { lang:"zh-CN", seq:0, spectra:[], window:null, view:null, analysis:[], compare:null, comparisonReasons:[], sweep:[], sweepEligible:[], sweepParams:null,
    issues:[], importNotice:null, sweepWorking:false, drag:null, dragCounter:0, loading:false, requestToken:0, catalog:null, plot:null, plotted:[], zoomPossible:false, metaId:null };
  const t = (k) => T[k]?.[state.lang === "en" ? 1 : 0] || k;
  const finite = (v) => typeof v === "number" && Number.isFinite(v);
  const num = (v) => v === null || v === undefined || (typeof v === "string" && !v.trim()) ? null : (Number.isFinite(Number(v)) ? Number(v) : null);
  const f = (v) => !finite(v)?"—":v!==0&&(Math.abs(v)<1e-4||Math.abs(v)>=1e6)?v.toExponential(4):new Intl.NumberFormat(state.lang, {maximumSignificantDigits:6, useGrouping:false}).format(v);
  const short = (v) => finite(v) ? String(+v.toFixed(6)) : "";
  const interval = (d) => d && finite(d.start) && finite(d.end) ? `${f(d.start)}–${f(d.end)} nm` : "—";
  const perc = (r) => finite(r) ? f(100*r)+"%" : "—";
  const el = (tag,text,cls) => { const n=document.createElement(tag); if(text!==undefined) n.textContent=text; if(cls) n.className=cls; return n; };
  const svgEl = (tag, at={}, text) => { const n=document.createElementNS(ns,tag); for(const [k,v] of Object.entries(at)) n.setAttribute(k,String(v)); if(text!==undefined)n.textContent=text; return n; };
  const replace = (n,...c) => n.replaceChildren(...c);
  const selected = () => state.spectra.filter(s=>s.visible);
  const normalize = () => $("normalization").value;
  const negative = () => $("negative-mode").value;
  const cmpMode = () => $("compare-mode").value;
  const scaleFactor = (s) => ({um:1000,"µm":1000,"μm":1000,angstrom:.1,"å":.1}[String(s.metadata?.wavelengthUnit||"nm").trim().toLowerCase()]||1);
  const safeRange = (s) => {
    let lo=Infinity,hi=-Infinity;
    const sc=scaleFactor(s);
    for(let i=0;i<s.wavelengths.length;i++) if(finite(s.wavelengths[i])&&finite(s.values[i])) {
      const x=s.wavelengths[i]*sc;if(x>0) { if(x<lo)lo=x;if(x>hi)hi=x; }
    }
    return hi>lo ? {start:lo,end:hi} : null;
  };
  const range = (arr, intersection=false) => {
    const v=arr.map(safeRange);
    if(intersection && v.some(x=>!x)) return null;
    const d=v.filter(Boolean);
    if(!d.length)return null;
    const a=(intersection?Math.max:Math.min)(...d.map(x=>x.start)), b=(intersection?Math.min:Math.max)(...d.map(x=>x.end));
    return b>a?{start:a,end:b}:null;
  };
  const issueString = (o) => {
    if(typeof o==="string")return o;
    const rows=o.rows?.length?` (${o.rows.join(", ")})`:"";
    const opts=o.uiKey?t(o.uiKey):state.lang==="en" ? (o.messageEn || o.en || o.code || o.message) : (o.message || o.code);
    return [o.label,opts].filter(Boolean).join(": ")+rows;
  };
  const reportIssues=()=>{const d=$("import-issues");replace(d,...state.issues.slice(0,70).map(o=>el("li",issueString(o))));};
  const sayImport=(key,count=null,extra="")=>{state.importNotice={key,count,extra};renderImportStatus();};
  function renderImportStatus(){
    const a=state.importNotice;
    $("import-status").textContent=!a?"":a.count===null?t(a.key):`${t(a.key)} ${a.count} ${t("traces")}${a.extra}`;
  }
  function languages() {
    document.documentElement.lang=state.lang;
    document.title=t("title")+" | "+VERSION;
    for(const n of document.querySelectorAll("[data-i18n]"))n.textContent=t(n.dataset.i18n);
    for(const n of document.querySelectorAll("[data-i18n-aria]"))n.setAttribute("aria-label",t(n.dataset.i18nAria));
    for(const n of document.querySelectorAll("[data-i18n-title]"))n.title=t(n.dataset.i18nTitle);
    $("language-toggle").textContent=state.lang==="en"?"中文":"English";
    $("language-toggle").lang=state.lang==="en"?"zh-CN":"en";
    $("language-toggle").setAttribute("aria-label",state.lang==="en"?"切换到中文":"Switch to English");
    renderImportStatus();
    document.dispatchEvent(new CustomEvent("spectral:language",{detail:state.lang}));
  }
  function setWindow(w) {
    state.window=w?{start:w.start,end:w.end}:null;
    $("window-start").value=w?String(w.start):"";
    $("window-end").value=w?String(w.end):"";
  }
  function addSeries(raw, origin={}) {
    if(!raw || !Array.isArray(raw.wavelengths)||!Array.isArray(raw.values)||raw.wavelengths.length!==raw.values.length)return false;
    if (state.spectra.length>=MAX_SESSION_TRACES||state.spectra.reduce((n,s)=>n+s.wavelengths.length,0)+raw.wavelengths.length>MAX_SESSION_POINTS) return false;
    const prov={...raw.provenance,...origin};
    const sourceKey=origin.builtin?(origin.key||raw.id):null;
    if(sourceKey && state.spectra.some(d=>d.sourceKey===sourceKey))return false;
    const metadata={...(raw.metadata||{})};
    // Preserve non-UI metadata, but do not convert generic QC tags into a shared scale.
    metadata.wavelengthUnit ||= metadata.wavelength_unit || "nm";
    metadata.excitationNm ??= metadata.excitation_nm ?? null;
    metadata.sourceGroup ||= metadata.source_group || metadata.source_family || origin.paperDoi || "";
    metadata.intensityUnit ||= metadata.intensity_unit || "";
    metadata.instrument ||= metadata.instrument_name || "";
    metadata.instrumentCorrection ||= metadata.instrument_correction || "";
    if(!metadata.scale)metadata.scale = /normali[sz]ed|归一/i.test(metadata.normalization||"") && !/not normali[sz]ed/i.test(metadata.normalization||"") ? "independent_normalized":"unknown";
    metadata.scaleEvidence ||= "";
    state.undoRemoved=null;
    const own=state.seq++;
    state.spectra.push({...raw, id:"trace-"+(own+1), originalId:raw.id, sourceKey, metadata, provenance:prov, color:palettes[own%palettes.length], visible:true,
      label:String(raw.label||raw.name|| ("Trace "+(own+1))).slice(0,240)});
    return true;
  }
  const noControl = () => { if(E && typeof E.analyze==="function" && typeof E.importMatrix==="function")return false; sayImport("noEngine");return true; };
  const guessUnit = (v) => {
    const s=String(v??"").toLowerCase();
    if(/angstrom|å|ångström/.test(s))return "angstrom";
    if(/(?:^|[^a-z])(?:um|µm|μm)(?:$|[^a-z])|micromet/.test(s))return "um";
    if(/(?:^|[^a-z])nm(?:$|[^a-z])|nanomet/.test(s))return "nm";
    return null;
  };
  const guessKind = (value) => {
    const s=String(value??"").toLowerCase();
    if(/emis|fluorescen|\bpl\b|发射|荧光/.test(s)&&!/excitation|激发/.test(s))return "emission";
    if(/absorp|absorbance|\babs\b|吸收|光密度/.test(s))return "absorption";
    if(/excitation|激发/.test(s))return "excitation";
    return "unknown";
  };
  const waveHeader = v => /wavelength|波长|lambda|λ|^\s*(?:nm|um|µm|μm|angstrom|å)\s*$/i.test(String(v??""));
  const groupHeader = v => /^\s*(?:series|group|trace|sample|spectrum|分组|样品|谱图|曲线)(?:\s*[-_]?\s*(?:id|name|label))?\s*$/i.test(String(v??""));
  const signalHeader = v => /(?:^|[^a-z])intensity(?:$|[^a-z])|absorbance|强度|信号|^counts$|^\s*value\s*$/i.test(String(v??""));
  function matrixImport(matrix,source,sheet="",delimiter="") {
    if(!matrix?.length)return {series:[],issues:[{uiKey:"skippedData"}]};
    const wRow=matrix.slice(0,16).findIndex(r=>r.some(waveHeader));
    const first=matrix.findIndex(r=>r.some(v=>v!==null && v!==undefined && String(v).trim()!==""));
    if(first<0)return {series:[],issues:[{uiKey:"skippedData"}]};
    const hdr=wRow>=0?wRow:first;
    const h=matrix[hdr];
    const fields=matrix[first].map(v=>String(v??"").trim().toLowerCase());
    if(fields.includes("software_version")&&(fields.includes("signed_area")||fields.includes("retained_fraction")))
      return {series:[],issues:[{uiKey:"metricsNotSpectra"}]};
    if(/(?:^|[ _])(raman|wavenumber|frequency|energy)\b|波数|能量|cm\s*(?:[-−^]*1|⁻¹)|\bev\b/.test(String(h[0]??"").toLowerCase())&&!waveHeader(h[0]))return {series:[],issues:[{uiKey:"energyAxis"}]};
    const guessedCol=h.findIndex(waveHeader), xCol=guessedCol>=0?guessedCol:0;
    const u=guessUnit(h[xCol]);
    const dd=[";","\t","space","whitespace"].includes(delimiter)&&matrix.slice(hdr+1,hdr+15).some(row=>row.some(v=>typeof v==="string"&&/^[-+]?\d+,\d+(?:[eE][-+]?\d+)?$/.test(v.trim())));
    const catalogExport=h.length>5&&String(h[0]).trim()==="wavelength"&&String(h[1]).trim()==="intensity"&&String(h[2]).trim()==="series"&&String(h[3]).trim()==="wavelength_unit"&&String(h[4]).trim()==="spectrum_id";
    const opts={source,sheet,delimiter,decimalComma:dd,wavelengthUnit:u||"nm",xColumn:xCol,kind:guessKind(sheet+" "+source),
      metadata:{sourceFile:source, sourceSheet:sheet, wavelengthUnitEvidence:u?"column_header":"assumed_nm_pending_user_check"}};
    if(catalogExport) {
      opts.headerRow=hdr; opts.xColumn=0; opts.yColumn=1; opts.groupColumn=2;
      const getConst=k=>{
        if(typeof k!=="string"||!k)return ""; const ix=h.indexOf(k);if(ix<0)return "";
        let val;
        for(const row of matrix.slice(hdr+1)) {
          if(!row.some(v=>v!==null&&v!==undefined&&String(v).trim()))continue;
          const n=String(row[ix]??"").trim();if(val!==undefined&&n!==val)return "";
          val=n;
        }
        return val||"";
      };
      const qi=h.indexOf("qc_tier");
      if(qi>=0&&matrix.slice(hdr+1).some(r=>String(r[qi]??"").trim().toUpperCase()==="Q0"))
        return {series:[],issues:[{uiKey:"catalogQ0"}]};
      const gu=getConst("wavelength_unit");
      opts.wavelengthUnit=guessUnit(gu)||"nm";
      opts.kind=getConst("kind")||"unknown";
      opts.metadata={...opts.metadata,wavelengthUnitEvidence:guessUnit(gu)?"catalog_csv_explicit_unit":"assumed_nm_pending_user_check",
        origin:"catalog_csv_reimport",upstreamMetadataEvidence:"copied from the imported CSV; no source or calibrated scale authenticated",
        paperDoi:getConst("paper_doi"),datasetDoi:getConst("dataset_doi"),sourceUrl:getConst("source_url"),
        rawFileLocator:getConst("file_locator"),license:getConst("license"),licenseUrl:getConst("license_url"),source_authors:getConst("original_creators"),
        source_title:getConst("source_title"), upstream_file_url:getConst("upstream_file_url"), original_spectrum_id:getConst("spectrum_id"),
        archive_member:getConst("archive_member"), raw_sha256:getConst("raw_sha256"), raw_sha256_scope:getConst("raw_sha256_scope"),
        trace_sha256_nm_y:getConst("source_trace_sha256")||getConst(h.find(k=>typeof k==="string"&&/^task[0-9]+_trace_sha256$/i.test(k))), license_evidence:getConst("license_evidence_url"),
        license_evidence_sha256:getConst("license_evidence_sha256"), qc_tier:getConst("qc_tier"), identity:getConst("identity_class"),
        intensityUnit:getConst("intensity_unit"),phase:getConst("phase"),solvent:getConst("solvent"),concentration:getConst("concentration"),
        excitationNm:num(getConst("excitation_nm")),temperature:getConst("temperature"),scale:"unknown",scaleEvidence:""};
      const out=E.importMatrix(matrix,opts);
      if(!guessUnit(gu)&&out.series.length)out.issues.push({uiKey:"addUnit"});
      const nm=getConst("compound_name");if(nm&&out.series.length===1)out.series[0].label=nm;
      return out;
    }
    if(wRow>=0)opts.headerRow=wRow;
    const gCol=wRow>=0?h.findIndex(groupHeader):-1, yCol=wRow>=0?h.findIndex(signalHeader):-1;
    if(gCol>=0&&yCol>=0&&gCol!==xCol&&yCol!==xCol&&yCol!==gCol) { opts.groupColumn=gCol;opts.yColumns=[yCol];opts.kind=guessKind(h[yCol])!=="unknown"?guessKind(h[yCol]):opts.kind; }
    else if(wRow>=0) {
      const ww=h.flatMap((v,k)=>waveHeader(v)?[k]:[]);
      if(ww.length>1&&ww.every((x,j)=>x===j*2)&&h.length===2*ww.length)
        opts.columns=ww.map(x=>({xColumn:x,yColumn:x+1,wavelengthUnit:guessUnit(h[x])||"nm",
          metadata:{wavelengthUnitEvidence:guessUnit(h[x])?"column_header":"assumed_nm_pending_user_check"},kind:guessKind(h[x+1])==="unknown"?opts.kind:guessKind(h[x+1])}));
      else {
        const aux=v=>/^\s*(?:spectrum[_ ]?id|wavelength[_ ]?unit|sample[_ ]?id|group|temperature|excitation(?:_nm)?|emission_monitor_nm|concentration|solvent|phase|instrument(?:_correction)?|qc(?:_tier)?|time|water_fraction|raw_sha256|(?:dataset|paper)_doi|license|来源|浓度|温度|溶剂|相态|激发(?:波长)?|仪器|单位)\s*$/i.test(String(v??""));
        if(h.some((v,k)=>k!==xCol&&guessKind(v)!=="unknown")||h.some(aux))
          opts.columns=h.flatMap((v,k)=>k===xCol||aux(v)?[]:[{xColumn:xCol,yColumn:k,kind:guessKind(v)==="unknown"?opts.kind:guessKind(v)}]);
      }
    }
    const out=E.importMatrix(matrix,opts);
    if(out.series.some(s=>s.metadata.wavelengthUnitEvidence==="assumed_nm_pending_user_check"))out.issues.push({uiKey:"addUnit"});
    if(!out.series.length&&!out.issues.length)out.issues.push({uiKey:"skippedData"});
    return out;
  }
  async function importFiles(files) {
    if(noControl()||!files?.length)return;
    const token=++state.requestToken;
    state.loading=true; state.issues=[];
    setAvailable();sayImport("reading");reportIssues();
    let added=0;
    const errors=files.length>MAX_FILES?[{uiKey:"tooManyFiles"}]:[];
    const pushIssues=(src,list)=>{for(const q of list||[]) errors.push(typeof q==="string"?src+": "+q:{...q,label:[src,q.label].filter(Boolean).join(" / ")});};
    try {
      for(const file of Array.from(files).slice(0,MAX_FILES)) {
        if(state.requestToken!==token)return;
        const source=file.name;
        if(file.size>32*1024*1024){pushIssues(source,[{uiKey:"tooLarge"}]);continue;}
        try {
          const extension=source.split(".").at(-1).toLowerCase();
          if(extension==="xlsx") {
            if(typeof globalThis.readXlsx!=="function")throw new Error("XLSX component unavailable");
            const w=await globalThis.readXlsx(file);
            if(state.requestToken!==token)return;
            pushIssues(source,w.warnings||w.issues);
            for(const sheet of w.sheets||[]) {
              const result=matrixImport(sheet.matrix||sheet.rows,source,sheet.name);
              const label=source+" / "+sheet.name;
              pushIssues(label,result.issues);
              if(!result.series.length)pushIssues(label,[{uiKey:"skipped"}]);
              for(const s of result.series)if(addSeries(s,{sourceFile:source,sourceSheet:sheet.name}))added++;else pushIssues(label,[{uiKey:"capTraces"}]);
            }
          } else if(["csv","tsv","txt","dat"].includes(extension)||(!source.includes(".")&&/^text\//i.test(file.type))) {
            const bytes=new Uint8Array(await file.arrayBuffer());
            const encoding=bytes[0]===255&&bytes[1]===254?"utf-16le":bytes[0]===254&&bytes[1]===255?"utf-16be":"utf-8";
            let content;
            try {
              content=new TextDecoder(encoding,{fatal:true}).decode(bytes);
              if(/[\x00\ufffd]/.test(content))throw Error("invalid text");
            } catch (_) {pushIssues(source,[{uiKey:"encodingError"}]);continue;}
            if(state.requestToken!==token)return;
            const mat=E.parseDelimited(content);
            const result=matrixImport(mat.matrix||[mat.headers,...mat.rows],source,"",mat.delimiter);
            pushIssues(source,result.issues);
            for(const s of result.series)if(addSeries(s,{sourceFile:source}))added++;else pushIssues(source,[{uiKey:"capTraces"}]);
          } else pushIssues(source,[{uiKey:"errorType"}]);
        } catch (err) { pushIssues(source,[{code:err.code,message:err.message||String(err),messageEn:err.message}]); }
      }
    } finally {
      if(state.requestToken===token) {
        state.loading=false;state.issues=errors;
        sayImport("imported",added);
        reportIssues(); afterSelection(added>0);
      }
    }
  }
  function mountCatalog() {
    const n=$("catalog-mount");replace(n);
    const hasCatalog=!!document.getElementById("uvs-catalog-data");
    $("catalog-details").hidden=!hasCatalog;
    $("empty-catalog").hidden=!hasCatalog;
    $("empty-demo").hidden=hasCatalog;
    $("plot-empty-hint").dataset.i18n=hasCatalog?"emptyText":"starterEmpty";
    $("plot-empty-hint").textContent=t(hasCatalog?"emptyText":"starterEmpty");
    if(!hasCatalog)return;
    if(globalThis.UVSpectralCatalog?.mount) {
      state.catalog=globalThis.UVSpectralCatalog.mount(n, d=>{
        if(noControl())return false;
        const a=d.wavelengths?d:{id:d.id,label:d.label||d.name,wavelengths:d.x,values:d.y,kind:d.kind,metadata:{wavelengthUnit:d.unit,...d.metadata}};
        const m=a.metadata||{};
        if(a.kind==="emission"&&m.paper_doi==="10.1021/jacs.4c00292"&&String(m.locator||"").includes("PL_spectra_soln.xlsx")&&m.excitationNm===520) {
          a.metadata={...m,settingsGroup:"CAM.107368 phenyl TTM, 0.1 mM toluene, 520 nm, FS5, Raw solution PL",
            wavelengthUnitEvidence:"catalog_publisher_nm",scale:"unknown",scaleEvidence:""};
        }
        const ok=addSeries(a,{builtin:true,key:"catalog:"+a.id, sourceFile:d.metadata?.raw_file, sourceSheet:d.metadata?.locator});
        if(ok)afterSelection(true);
        return ok;
      });
    } else n.textContent=t("noCatalog");
  }
  function demo() {
    if(noControl())return;
    const d=globalThis.UVS_DEMO;
    if(!d?.rows) { sayImport("demoMissing");return; }
    const out=E.importMatrix(d.rows,{wavelengthUnit:"nm",kind:"emission",source:d.title,sheet:d.locator, metadata:{
      wavelengthUnit:"nm",wavelengthUnitEvidence:"author_column", sourceGroup:d.doi+" / Fig. 1e", settingsGroup:"BPBBT source Figure 1e only",
      conditionAxis:"water_fraction", concentration:"10 µM", excitationNm:831, phase:"liquid series", material:"BPBBT", solvent:"THF/water v/v series (0% is THF)",
      instrument:"PTI QM40", intensityUnit:"a.u.", scale:"author_shared",
      scaleEvidence:"Paper Fig. 1e shows the author condition series; Fig. 1f explicitly reports relative signal I/I0 with pure THF as the reference. The archived response, gain and absolute calibration are not independently established. Restricted to diagnostic calculations on this embedded Fig. 1e example.",
      sourceScaleNote:d.sourceScaleNote, paperDoi:d.doi, url:d.url, dataUrl:d.dataUrl, license:d.license, licenseUrl:d.licenseUrl, authors:d.authors
    }});
    let count=0, limited=0;
    for(const raw of out.series) {
      if(state.spectra.some(s=>s.sourceKey==="demo:"+raw.id))continue;
      const frac=String(raw.label).match(/(\d+)\s*%/)?.[1];
      raw.metadata={...raw.metadata,waterFraction:frac??null,solventCondition:frac==="0"?"THF":"THF/water",recordedPhase:frac==="0"?"solution":"liquid mixture"};
      if(addSeries(raw,{builtin:true,key:"demo:"+raw.id,sourceFile:d.title,sourceSheet:d.locator,locator:d.locator,paperDoi:d.doi,license:d.license,sourceUrl:d.url}))count++;else limited++;
    }
    if(count)sayImport("imported",count," · BPBBT");else sayImport(limited?"capTraces":"duplicateDemo");
    state.issues=limited?[...out.issues,{uiKey:"capTraces"}]:out.issues;reportIssues();
    if(count)afterSelection(true);
  }
  function setAvailable() {
    const a=selected().length>0;
    for(const id of ["pan-left","pan-right","zoom-in","zoom-out","reset-view","window-start","window-end","reset-window","normalization","negative-mode","compare-mode",
      "run-sweep","sweep-step","sweep-edge","download-svg","download-png","download-csv","download-json"]) $(id).disabled=!a;
    $("undo-remove").hidden=!state.undoRemoved;
    $("undo-remove").disabled=state.loading;
    $("clear-all").disabled=!state.spectra.length&&!state.loading&&!state.undoRemoved&&!state.issues.length;
    $("toggle-all").disabled=!state.spectra.length;
    $("import-button").disabled=state.loading;
    $("load-demo").disabled=state.loading;
    $("run-sweep").disabled=!a||state.sweepWorking;
    $("cancel-sweep").hidden=!state.sweepWorking;
    $("file-input").disabled=state.loading;
    $("export-sweep").disabled=!state.sweep.length;
  }
  function parseWindowFields() {
    const start=num($("window-start").value),end=num($("window-end").value);
    const ok=start!==null&&end!==null&&start>0&&end>start;
    for(const id of ["window-start","window-end"])$(id).setAttribute("aria-invalid",String(!ok&&selected().length>0));
    return ok?{start,end}:null;
  }
  function statusWindow() {
    const $w=$("window-status"), common=range(selected(),true);
    $w.classList.toggle("error",!state.window&&!!selected().length);
    $w.textContent=!selected().length?"":!state.window?t("invalidInput"):common?`${t("common")}: ${interval(common)}`:t("noneCommon");
  }
  function afterSelection(fit=false) {
    const ls=selected();
    if(fit||!state.view)state.view=range(ls);
    if(!ls.length){setWindow(null);state.view=null;}
    else if(!state.window)setWindow(range(ls,true)||range(ls));
    parseWindowFields();
    invalidateSweep();
    renderAll();
  }
  function kindLabel(k) { return k==="emission"?t("emitted"):k==="absorption"?t("absorbed"):k==="excitation"?t("excited"):k==="unknown"||!k?t("pendingLabel"):String(k); }
  function renderTraces() {
    const box=$("spectra-list"); const prior=box.contains(document.activeElement)?document.activeElement.id:null;
    replace(box);
    $("spectral-count").textContent=String(state.spectra.length);
    for(const item of state.spectra) {
      const n=el("div",undefined,"spectrum-row"), radio=el("input");
      radio.type="checkbox"; radio.id="show-"+item.id; radio.checked=item.visible;
      radio.setAttribute("aria-label",item.label);
      radio.onchange=()=>{item.visible=radio.checked;afterSelection(true);};
      const name=el("label",undefined,"spec-label");
      name.htmlFor=radio.id; name.title=item.label;
      const swatch=el("span",undefined,"swatch"); swatch.style.backgroundColor=item.color;
      name.append(swatch,el("span",item.label,"spec-text"));
      const ed=el("button","⋯","icon-button");
      ed.type="button"; ed.id="edit-"+item.id; ed.title=t("meta")+": "+item.label;ed.setAttribute("aria-label",ed.title);
      ed.onclick=()=>openMeta(item);
      const del=el("button","×","icon-button");
      del.type="button"; del.id="remove-"+item.id; del.title=t("remove")+": "+item.label;del.setAttribute("aria-label",del.title);
      del.onclick=()=>{
        const index=state.spectra.indexOf(item);
        state.undoRemoved={index,item,window:state.window};
        state.spectra=state.spectra.filter(q=>q.id!==item.id);afterSelection(true);
        const next=state.spectra[Math.min(index,state.spectra.length-1)]; (next?$("remove-"+next.id):$("import-button"))?.focus();
      };
      const src=item.provenance.sourceFile||item.provenance.source||item.metadata.datasetDoi||item.metadata.paperDoi;
      n.append(radio,name,ed,del,el("span",[kindLabel(item.kind),src].filter(Boolean).join(" · "),"spectral-meta"));box.append(n);
    }
    if(prior)$(prior)?.focus({preventScroll:true});
  }
  const METAFIELDS=[
    ["kind","kind", "select", [["unknown","pendingLabel"],["emission","emitted"],["absorption","absorbed"],["excitation","excited"]]],
    ["wavelengthUnit","unit","units",[["nm","nm"],["um","µm"],["angstrom","Å"]]],
    ["material","material"],["phase","phase"],["solvent","solvent"],["concentration","concentration"],["temperature","temperature"],
    ["excitationNm","excitation","number"],["instrument","instrument"],["geometry","geometry"],
    ["instrumentCorrection","response"],["responseCalibration","calibrationEvidence"],["gain","gain"],["exposureMs","exposureMs","number"],["sampleBasis","sampleBasis"],
    ["intensityUnit","quantityUnit"],["sourceGroup","sourceGroup"],["settingsGroup","settingsGroup"],
    ["scale","scaleBasis","select",[["unknown","scaleUnknown"],["independent_normalized","scaleIndependent"],["author_shared","scaleShared"],["calibrated_shared","scaleCal"]]],
    ["scaleEvidence","scaleEvidence"],["paperDoi","citation"]
  ];
  function openMeta(s) {
    state.metaId=s.id;
    $("meta-title").textContent=s.label;
    replace($("meta-fields"));
    for(const [key,label,type,opts] of METAFIELDS) {
      const wrap=el("label");
      wrap.append(el("span",t(label)));
      const control=el(opts?"select":"input"); control.name=key;control.id="meta-"+key;
      const value=key==="kind"?s.kind:s.metadata[key]??(key==="paperDoi"?s.metadata.paper_doi:"");
      if(opts) {
        for(const [v,l] of opts) {
          const o=el("option",type==="units"?l:t(l));o.value=v;control.append(o);
        }
        control.value=String(value??"");
        if(control.selectedIndex<0) {
          if(type==="units") control.value=scaleFactor(s)===1000?"um":scaleFactor(s)===.1?"angstrom":"nm";
          if(key==="kind")control.value="unknown";
          if(key==="scale")control.value="unknown";
        }
      } else {
        control.type=type||"text";control.value=value??"";
        if(type==="number"){control.step="any";control.min=key==="exposureMs"?"0":"1";}else control.maxLength=1500;
      }
      if(s.sourceKey)control.disabled=true; // Built-in provenance is not editable into stronger evidence.
      wrap.append(control);$("meta-fields").append(wrap);
    }
    const axis=$("meta-verify-unit");axis.checked=s.metadata.wavelengthUnitEvidence==="manual_verified";
    axis.disabled=!!s.sourceKey;
    const p=s.provenance||{},m=s.metadata||{};
    $("meta-source").textContent=[
      [p.sourceFile||p.source||m.source_file,p.sourceSheet||p.sheet||m.sheet||m.locator].filter(Boolean).join(" · "),
      [m.paperDoi||m.paper_doi,p.sourceUrl||m.url||m.source_url,m.datasetDoi||m.dataset_doi].filter(Boolean).join(" · "),
      [m.authors||m.source_authors,m.license||p.license,m.licenseUrl||m.license_url].filter(Boolean).join(" · "),
      m.sourceScaleNote||m.raw_intensity_comparability||"",
    ].filter(Boolean).join("\n");
    $("metadata-form").querySelector('[type="submit"]').disabled=!!s.sourceKey;
    const d=$("metadata-dialog"); if(typeof d.showModal==="function"){if(!d.open)d.showModal();}else d.setAttribute("open","");
  }
  function closeDialog(id) {
    const d=$(id); if(d.open&&typeof d.close==="function")d.close();else d.removeAttribute("open");
  }
  function saveMeta(event) {
    event.preventDefault();
    const s=state.spectra.find(x=>x.id===state.metaId);if(!s||s.sourceKey)return;
    const form=new FormData(event.currentTarget);
    const beforeUnit=s.metadata.wavelengthUnit;
    for(const [k] of METAFIELDS) {
      const v=String(form.get(k)||"").trim();
      if(k==="kind")s.kind=v;
      else if(k==="excitationNm"||k==="exposureMs")s.metadata[k]=num(v);
      else s.metadata[k]=v;
    }
    if(form.has("verifyWavelengthUnit"))s.metadata.wavelengthUnitEvidence="manual_verified";
    else if(s.metadata.wavelengthUnit!==beforeUnit||s.metadata.wavelengthUnitEvidence==="manual_verified") {
      s.metadata.wavelengthUnitEvidence="manual_unit_pending_user_check";
    }
    if(s.metadata.wavelengthUnit!==beforeUnit){setWindow(null);state.view=null;}
    closeDialog("metadata-dialog");afterSelection(s.metadata.wavelengthUnit!==beforeUnit);
    $("edit-"+s.id)?.focus({preventScroll:true});
  }
  function niceTicks(a,b,k) {
    const ideal=(b-a)/Math.max(2,k), pow=Math.pow(10,Math.floor(Math.log10(ideal))), frac=ideal/pow;
    let step=(frac<=1?1:frac<=2?2:frac<=5?5:10)*pow;
    if(!(step>0&&finite(step)))return [a,b];
    const first=Math.ceil(a/step)*step; const out=[];
    for(let i=0;i<22&&first+i*step<=b+step*1e-9;i++)out.push(first+i*step);
    return out;
  }
  function makePlotPoints() {
    const mode=normalize(), out=[];
    for(const s of selected()) {
      const d=safeRange(s);
      if(!d)continue;
      const a=E.analyze(s,{start:d.start,end:d.end,normalize:mode});
      const denom=a.processed?.normalization?.factor || (mode==="none"?1:null);
      if(denom===null) { out.push({s,missing:true,issues:a.issues});continue; }
      const seg=a.preview?.segments || [];
      if(!seg.length && a.processed)seg.push({wavelengths:a.processed.wavelengths,values:a.processed.values.map(y=>y*denom)});
      out.push({s,segments:seg,denom,normalization:a.processed?.normalization||{mode:"none",factor:1,unit:"source unit"}});
    }
    return out;
  }
  function updateChartData() { state.plotted=E?.analyze?makePlotPoints():[]; }
  function renderPlot() {
    const svg=$("plot"), box=svg.getBoundingClientRect();
    const W=Math.max(320,Math.round(box.width||900)),H=Math.max(244,Math.round(box.height||490));
    const M={left:W<470?52:68,right:W<470?15:24,top:20,bottom:48};
    const vx0=M.left,vx1=W-M.right,vy0=M.top,vy1=H-M.bottom;
    svg.setAttribute("viewBox",`0 0 ${W} ${H}`);
    const priorFocus=document.activeElement?.dataset?.handle;
    replace(svg,svgEl("title",{id:"plot-title"},t("imageLabel")));
    const vis=selected(), d=state.view||range(vis);
    $("plot-empty").hidden=!!d;
    state.plot=null;
    if(!d||!(d.end>d.start))return;
    const span=d.end-d.start,xPos=x=>vx0+(x-d.start)*(vx1-vx0)/span;
    let low=Infinity,high=-Infinity;
    for(const p of state.plotted)for(const a of p.segments||[]) {
      for(let i=0;i<a.wavelengths.length;i++) {
        const x=a.wavelengths[i], q=a.values[i]/p.denom;
        if(finite(q)&&((x>=d.start&&x<=d.end)||(i>0&&Math.max(x,a.wavelengths[i-1])>=d.start&&Math.min(x,a.wavelengths[i-1])<=d.end))) {
          if(q<low)low=q;if(q>high)high=q;
          if(i>0){const prev=a.values[i-1]/p.denom;if(finite(prev)){ if(prev<low)low=prev;if(prev>high)high=prev; }}
        }
      }
    }
    if(!finite(low)||!finite(high)){low=0;high=1;} else if(low===high){const pad=Math.max(Math.abs(low)*.1,1);low-=pad;high+=pad;}
    const pad=(high-low)*.045;low-=pad;high+=pad;
    const yPos=y=>vy1-(y-low)*(vy1-vy0)/(high-low);
    const frame={x:vx0,y:vy0,width:vx1-vx0,height:vy1-vy0};
    state.plot={W,H,x0:vx0,x1:vx1,y0:vy0,y1:vy1,span,domain:d,xPos,yPos};
    const defs=svgEl("defs");const cp=svgEl("clipPath",{id:"window-chart-clip"});cp.append(svgEl("rect",frame));defs.append(cp);svg.append(defs);
    svg.append(svgEl("rect",{x:0,y:0,width:W,height:H,fill:"#fbfdfd"}),svgEl("rect",{...frame,fill:"#fff",stroke:"#d6e4e5"}));
    const intervalW=state.window;
    const clipped=svgEl("g",{"clip-path":"url(#window-chart-clip)"});
    if(intervalW&&intervalW.end>d.start&&intervalW.start<d.end) {
      const xa=xPos(Math.max(d.start,intervalW.start)),xb=xPos(Math.min(d.end,intervalW.end));
      clipped.append(svgEl("rect",{x:xa,y:vy0,width:Math.max(0,xb-xa),height:vy1-vy0,fill:"#fff5e7"}));
    }
    const xt=niceTicks(d.start,d.end,W<480?5:8),yt=niceTicks(low,high,6);
    for(const x of xt) {
      const x0=xPos(x);
      clipped.append(svgEl("line",{x1:x0,x2:x0,y1:vy0,y2:vy1,stroke:"#e6eff0"}));
      svg.append(svgEl("text",{x:x0,y:vy1+17,fill:"#40575a","text-anchor":"middle","font-size":11},f(x)));
    }
    for(const y of yt) {
      const y0=yPos(y);
      clipped.append(svgEl("line",{y1:y0,y2:y0,x1:vx0,x2:vx1,stroke:y===0?"#b9cacc":"#e6eff0"}));
      svg.append(svgEl("text",{x:vx0-5,y:y0+4,fill:"#40575a","text-anchor":"end","font-size":10},f(y)));
    }
    const units=new Set(vis.map(s=>s.metadata.intensityUnit).filter(Boolean));
    const yText=normalize()==="none"?(units.size===1&&vis.every(s=>s.metadata.intensityUnit)?[...units][0]:t("obsScale")):normalize()==="peak"?t("peakScale"):t("areaScale");
    svg.append(svgEl("text",{x:(vx0+vx1)/2,y:H-10,fill:"#315055","text-anchor":"middle","font-size":12},t("xAxis")),
      svgEl("text",{x:12,y:(vy0+vy1)/2,transform:`rotate(-90 12 ${(vy0+vy1)/2})`,fill:"#315055","text-anchor":"middle","font-size":11},yText));
    for(const p of state.plotted) {
      for(const seg of p.segments||[]) {
        const x=seg.wavelengths,y=seg.values;
        if(!x.length)continue;
        let path="",last=-2;
        for(let i=0;i<x.length;i++) {
          if(!(x[i]>=d.start&&x[i]<=d.end) &&
            !(i>0&&Math.min(x[i],x[i-1])<=d.end&&Math.max(x[i],x[i-1])>=d.start) &&
            !(i+1<x.length&&Math.min(x[i],x[i+1])<=d.end&&Math.max(x[i],x[i+1])>=d.start))continue;
          const px=xPos(x[i]),py=yPos(y[i]/p.denom);
          if(!finite(px)||!finite(py))continue;
          path+=(i===last+1?"L":"M")+px.toFixed(2)+" "+py.toFixed(2);
          last=i;
          if(x.length===1)clipped.append(svgEl("circle",{cx:px,cy:py,r:2.5,fill:p.s.color}));
        }
        if(path)clipped.append(svgEl("path",{d:path,fill:"none",stroke:p.s.color,"stroke-width":1.7,
          "stroke-linejoin":"round","stroke-linecap":"round","vector-effect":"non-scaling-stroke"}));
      }
    }
    svg.append(clipped);
    svg.append(svgEl("rect",{...frame,fill:"transparent",class:"zoom-plot","data-plot-area":"true","data-ui-only":"true"}));
    if(intervalW) for(const [side,val] of Object.entries(intervalW)) {
      if(val<d.start||val>d.end)continue;
      const x=xPos(val), ad=side==="start"?t("windowStart"):t("windowEnd");
      svg.append(svgEl("line",{x1:x,x2:x,y1:vy0,y2:vy1,stroke:"#b15311","stroke-width":2,"pointer-events":"none"}));
      const grip=svgEl("rect",{x:x-6,y:vy0+3,width:12,height:21,rx:3,fill:"#ad4f10",stroke:"#fff","pointer-events":"none"});
      svg.append(grip);
      const hit=svgEl("rect",{x:x-9,y:vy0,width:18,height:vy1-vy0,fill:"transparent",class:"handle-target","data-handle":side,
        "data-ui-only":"true",tabindex:"0",role:"slider","aria-orientation":"horizontal","aria-label":ad,
        "aria-valuemin":range(vis)?.start||d.start,"aria-valuemax":range(vis)?.end||d.end,"aria-valuenow":short(val)});
      hit.append(svgEl("title",{},ad+": "+f(val)));
      svg.append(hit);
    }
    if(priorFocus)svg.querySelector(`[data-handle="${priorFocus}"]`)?.focus({preventScroll:true});
  }
  function renderLegend() {
    const d=$("plot-legend");replace(d);
    for(const s of selected()) {
      const lab=el("span",undefined,"legend-entry"), sw=el("i",undefined,"swatch");
      sw.style.background=s.color;lab.append(sw,el("span",s.label));d.append(lab);
    }
    $("plot-readout").textContent=state.plotted.some(s=>s.missing)?t("noNorm"):
      normalize()==="none"&&new Set(selected().map(s=>s.metadata.intensityUnit||"")).size>1?t("incompatibleY"):"";
  }
  function areaKey(m=negative()) { return m==="clipped"?"clippedArea":"signedArea"; }
  function retentionKey(m=negative()) { return m==="clipped"?"clippedRetention":"signedRetention"; }
  function options(w,reference,mode=cmpMode()) {
    return {start:w.start,end:w.end,...(reference?{referenceStart:reference.start,referenceEnd:reference.end}:{}),areaMode:negative(),mode,normalize:"none"};
  }
  function strictGate(ls,mode) {
    const reasons=[];
    if(mode==="shape"||ls.length<2)return reasons;
    const has=(v)=>v!==undefined&&v!==null&&String(v).trim()!==""&&!/^(unknown|unspecified|not reported|n\/a|未知|—)$/i.test(String(v).trim());
    const push=(code,zh,en)=>reasons.push({code,message:zh,messageEn:en});
    if(normalize()!=="none")push("plot_normalized","请先切回原表图轴；图上各条自行归一不支持共尺度排序。","Switch to the source plot axis before displaying a shared-scale rank.");
    if(ls.some(s=> !["author_shared","calibrated_shared"].includes(s.metadata.scale) ||
       !has(s.metadata.scaleEvidence) || (mode==="absolute"&&s.metadata.scale!=="calibrated_shared") ||
       s.metadata.scale==="independent_normalized"))push("unverified_shared_scale",t("rawBlocked"),t("rawBlocked"));
    if(ls.some(s=>String(s.metadata.wavelengthUnitEvidence||"").endsWith("_pending_user_check")))push("unverified_wavelength","先确认原轴单位。","Confirm the source wavelength unit first.");
    if(ls.every(s=>s.sourceKey?.startsWith("demo:"))&&mode==="diagnostic")return reasons;
    for(const [key,keyT] of [["phase","phase"],["instrument","instrument"],["geometry","geometry"],["instrumentCorrection","response"],
      ["concentration","concentration"],["temperature","temperature"],["solvent","solvent"]]) {
      const v=ls.map(s=>s.metadata[key]);
      if((key==="solvent"||key==="concentration") && ls.every(s=>/solid|powder|film|crystal|膜|固|粉|晶/i.test(s.metadata.phase||"")) && !v.some(has))continue;
      if(v.some(x=>!has(x))||new Set(v.map(x=>String(x).trim().toLowerCase())).size>1)
        push("unverified_"+key,`未证实同一${T[keyT][0]}。`,`Matching ${T[keyT][1].toLowerCase()} is not confirmed.`);
    }
    if(ls.some(s=>s.kind==="emission")&&(ls.some(s=>!(num(s.metadata.excitationNm)>0))||new Set(ls.map(s=>num(s.metadata.excitationNm))).size>1))
      push("unverified_excitation","未证实同一激发波长。","Matching excitation wavelengths are not confirmed.");
    return reasons;
  }
  function comparison(ls,w,ref,mode=cmpMode()) {
    if(!w||!ref||ls.length<2||!E?.compare)return null;
    const guard=strictGate(ls,mode);
    if(guard.length)return {allowed:false,mode,reasons:guard,ranking:null,referenceRanking:null};
    return E.compare(ls,options(w,ref,mode));
  }
  const FLAG_EN={
    edge_truncated:"half height reaches an edge", multiple_halfmax_regions:"multiple half-height regions",
    reference_unavailable:"reference unavailable", out_of_range:"window extends beyond observed support",
    duplicate_wavelength:"repeated wavelength", large_gap:"wide wavelength gap", nonmonotone_axis:"nonmonotone wavelength axis",
    signed_retention_over_100:"negative signal can give signed retention >100%",
    edges_signal_high:"nonzero window edge", reversed_axis:"reverse order used for calculations",
    peak_on_window_edge:"window-edge maximum", fwhm_edge_truncated:"FWHM cut by a window edge",
    unknown_spectrum_kind:"unknown spectrum kind", different_spectrum_kind:"different spectrum kinds",
    missing_sourceGroup:"missing shared source group", wavelength_unit_unverified:"source wavelength unit unverified", source_scale_restricted:"restricted source scale", missing_settingsGroup:"missing shared settings group",
    source_normalized:"source curves are separately normalized", retention_unavailable:"retention unavailable", mismatched_exposureMs:"integration time or exposure differs", mismatched_instrumentCorrection:"instrument correction differs", mismatched_responseCalibration:"response calibration differs",
    negative_integrated_calibrated_signal:"negative calibrated integrated signal", unverified_shared_scale:"shared raw scale not verified", insufficient_points:"insufficient points"
  };
  const FLAG_ZH={
    edge_truncated:"窗口边界仍在半高以上", multiple_halfmax_regions:"存在多个半高区域",
    signed_retention_over_100:"负信号可导致带符号保留比例超过 100%",
    edges_signal_high:"边端仍带明显信号", reversed_axis:"计算前以反序读取原轴",
    peak_on_window_edge:"窗边是最大值", fwhm_edge_truncated:"窗口截断了半峰宽",
    tied_measured_maxima:"实测最高点有并列", no_observed_knots_in_window:"窗口内没有实测点",
    multiple_local_maxima:"窗内有多个局部峰", nonpositive_peak:"最高值非正"
  };
  const flag=(k)=>(state.lang==="en"?FLAG_EN[k]:FLAG_ZH[k])||k;
  const reason=(q) => !q? "" : (state.lang==="en"?q.messageEn||FLAG_EN[q.code]||q.code||q.message:q.message||FLAG_ZH[q.code]||q.code||q.messageEn);
  const idsToNames = (v) => (v||[]).map(id=>state.spectra.find(s=>s.id===id)?.label||id).join(" / ");
  function renderComparison(ls) {
    const d=$("comparison-note");replace(d);d.classList.remove("ok");
    if(!ls.length)return;
    if(ls.length===1){d.append(el("p",`${t("noBrightness")} ${t("supportedShape")}`));return;}
    const c=state.compare;
    if(c?.allowed) {
      d.classList.add("ok");
      d.append(el("p",c.mode==="shape"?t("supportedShape"):c.mode==="diagnostic"?t("supportedRaw"):t("supportedCal")));
      const leads=idsToNames(c.ranking?.leaders);
      if(leads)d.append(el("p",`${t("leaders")}: ${leads}${c.leaderChanged===null||c.leaderChanged===undefined?"":` · ${t("change")}: ${c.leaderChanged?t("changed"):t("stable")}`}`));
      if(c.mode==="shape")d.append(el("p",t("noBrightness")));
    } else {
      const strong=c?.reasons?.some(x=>x.code==="unverified_shared_scale"||x.code==="source_normalized");
      d.append(el("p",strong?t("rawBlocked"):cmpMode()==="shape"?`${t("noBrightness")} ${t("perTraceOnly")}`:`${t("noBrightness")} ${t("coreBlocked")}`));
      const first=[...new Set((c?.reasons||[]).map(reason).filter(Boolean))].slice(0,5);
      if(first.length)d.append(el("p",first.join(" · ")));
    }
  }
  function renderMetrics() {
    const ls=selected(),w=state.window,ref=range(ls,true), tb=$("metrics-body");
    replace(tb);
    state.analysis=[];
    state.compare=ls.length&&E?comparison(ls,w,ref):null;
    renderComparison(ls);
    if(!ls.length||!w||!E?.analyze)return;
    for(const s of ls) {
      const a=E.analyze(s,options(w,ref||safeRange(s),"shape")), m=a.metrics;
      const tr=el("tr");
      const messages=[...(a.issues||[]).map(reason),...(a.flags||[]).map(flag)];
      if(m&&m.fwhm===null&&m.fwhmStatus)messages.push(t("fwhmMissing")+": "+flag(m.fwhmStatus));
      if(a.domain)messages.unshift(t("coverage")+": "+interval(a.domain));
      if(!a.ok&&!messages.length)messages.push(t("areaUnavailable"));
      const cell=[s.label, f(m?.peakNm), f(m?.fwhm), f(m?.signedArea), f(m?.clippedArea),
        perc(m?.[retentionKey()]), [...new Set(messages)].join(" · ")||t("qualified")];
      for(const text of cell)tr.append(el("td",text));
      tr.dataset.spectrumId=s.id;
      tb.append(tr);
      state.analysis.push({s,a});
    }
  }
  function renderAll() {
    if(!E?.analyze&&state.spectra.length)sayImport("noEngine");
    setAvailable();renderTraces();statusWindow();updateChartData();renderPlot();renderLegend();renderMetrics();
  }
  function chartCoords(e) {
    const s=$("plot"), tf=s.getScreenCTM();
    if(tf&&s.createSVGPoint) {const p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(tf.inverse());}
    const r=s.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};
  }
  const clamp=(a,l,u)=>Math.max(l,Math.min(a,u));
  function fitView(v) {
    const full=range(selected());
    if(!full)return null;
    const span=clamp(v.end-v.start,(full.end-full.start)/800,full.end-full.start);
    const start=clamp(v.start,full.start,full.end-span);
    return {start,end:start+span};
  }
  function viewZoom(factor,anchor=.5) {
    const v=state.view||range(selected());if(!v)return;
    const len=v.end-v.start;
    const span=len*factor, center=v.start+anchor*len;
    state.view=fitView({start:center-span*anchor,end:center+span*(1-anchor)});
    renderPlot();
  }
  function moveView(r) {
    const v=state.view||range(selected());if(!v)return;
    const dx=(v.end-v.start)*r;
    state.view=fitView({start:v.start+dx,end:v.end+dx});renderPlot();
  }
  function moveHandle(which,n) {
    const full=range(selected()),old=state.window;if(!full||!old)return;
    const minDelta=Math.max(1e-5,(full.end-full.start)/100000);
    let value=which==="start"?clamp(n,full.start,old.end-minDelta):clamp(n,old.start+minDelta,full.end);
    value=Number(short(value));
    if(which==="start"&&value>=old.end||which==="end"&&value<=old.start)return;
    setWindow({...old,[which]:value});
    parseWindowFields();statusWindow();renderPlot();
  }
  function onPointerDown(e) {
    const p=state.plot;if (!p||e.button>0)return;
    const point=chartCoords(e),k=e.target.dataset?.handle;
    if(!k&&(point.x<p.x0||point.x>p.x1||point.y<p.y0||point.y>p.y1))return;
    if(k&&!state.window)return;
    state.drag={k,x:point.x,plot:p,view:{...p.domain},window:state.window?{...state.window}:null,id:e.pointerId};
    try {$("plot").setPointerCapture(e.pointerId);}catch(_){}
    $("plot").classList.add("is-dragging");e.preventDefault();
  }
  function onPointerMove(e) {
    const p=state.plot;if(!p)return;
    const sel=chartCoords(e),d=state.drag;
    if(d&&d.id===e.pointerId) {
      if(d.k) moveHandle(d.k,d.plot.domain.start+(sel.x-d.plot.x0)*d.plot.span/(d.plot.x1-d.plot.x0));
      else {
        const delta=(sel.x-d.x)*d.plot.span/(d.plot.x1-d.plot.x0);
        state.view=fitView({start:d.view.start-delta,end:d.view.end-delta});renderPlot();
      }
    } else if(sel.x>=p.x0&&sel.x<=p.x1&&sel.y>=p.y0&&sel.y<=p.y1) {
      const x=p.domain.start+(sel.x-p.x0)*p.span/(p.x1-p.x0);
      $("plot-readout").textContent=`${f(x)} nm · ${t("windowAxis")}: ${interval(state.window)}`;
    }
  }
  function endDrag(e,cancel=false) {
    const d=state.drag;if(!d||d.id!==e.pointerId)return;
    state.drag=null; $("plot").classList.remove("is-dragging");
    if(cancel) { state.view=d.view;setWindow(d.window);statusWindow();renderPlot(); }
    if(d.k||cancel){invalidateSweep();renderMetrics();}
  }
  function invalidateSweep() {
    state.sweep=[];state.sweepEligible=[];state.sweepParams=null;state.sweepWorking=false;
    $("sweep-table").hidden=true;
    $("sweep-note").textContent="";
    $("export-sweep").disabled=true;setAvailable();
  }
  function renderSweep() {
    const list=state.sweep, picked=selected();
    $("sweep-table").hidden=!list.length;
    $("export-sweep").disabled=!list.length;
    if(!list.length)return;
    const h=el("tr");for(const r of [t("windowStart"),t("windowEnd"),...picked.map(s=>s.label),t("leaders"),t("qcCol")])h.append(el("th",r));
    replace($("sweep-head"),h);
    const body=$("sweep-body");replace(body);
    for(const row of list) {
      const tr=el("tr");
      const vals=[f(row.start),f(row.end),...picked.map(s=>perc(row.retention[s.id])),
        row.allowed?idsToNames(row.leaders):"—",row.reasons?.length?row.reasons.map(reason).slice(0,2).join(" · "):row.allowed?t("qualified"):t("warningDetail")];
      for(const x of vals)tr.append(el("td",x));body.append(tr);
    }
    const okay=list.filter(x=>x.allowed).length;
    const p=state.sweepParams;
    const a=p.firstNominal,b=p.firstNear;
    $("sweep-note").textContent=`${list.length} ${t("sweepResults")} ${interval(p.reference)}. `+
      (picked.length<2?t("tooFewSweep"):!okay?t("sweepBlocked"):p.mode==="shape"?t("supportedShape"):p.mode==="diagnostic"?t("supportedRaw"):t("supportedCal"))+
      (a!==null?` ${t("firstNominal")}: ${f(a)} nm.`:"")+
      (b!==null?` ${t("firstNear")}: ${f(b)} nm.`:"")+
      (okay&&p.unresolvedPrefix?` ${t("sweepUnresolved")}`:"");
  }
  async function runSweep() {
    invalidateSweep();
    const ls=selected(),ref=range(ls,true),step=num($("sweep-step").value),edge=$("sweep-edge").value, mode=cmpMode();
    if(!E?.analyze||!ref||!(step>0)){$("sweep-note").textContent=t("sweepInvalid");return;}
    const span=ref.end-ref.start, steps=Math.max(1,Math.ceil(span/step-1e-10));
    const workload=ls.reduce((n,s)=>n+s.wavelengths.length,0)*steps;
    if(steps>MAX_SWEEP_WINDOWS||workload>MAX_SWEEP_WORK){$("sweep-note").textContent=t("sweepLimit");return;}
    const p={mode,edge,step,areaMode:negative(),reference:{...ref},sourceIds:ls.map(s=>s.id)};
    state.sweepParams=p;state.sweepWorking=true;setAvailable();
    $("sweep-note").textContent=t("sweepRunning");
    // Give the live region and loading text a frame before the bounded computation.
    await new Promise(resolve=>setTimeout(resolve,0));
    if(state.sweepParams!==p)return;
    try {
    const list=[];let pauseAt=performance.now();
    for(let i=0;i<steps;i++) {
      if(performance.now()-pauseAt>45) {
        await new Promise(resolve=>setTimeout(resolve,0));
        if(state.sweepParams!==p)return;
        pauseAt=performance.now();
      }
      const a=edge==="left"?ref.start+i*step:ref.start,b=edge==="right"?ref.end-i*step:ref.end;
      if(!(b>a))continue;
      const w={start:a,end:b};
      const c=comparison(ls,w,ref,mode);
      const retention={};const areas={};
      for(const s of ls) {
        const z=c?.results?.find(r=>r.id===s.id)?.analysis||E.analyze(s,options(w,ref,mode));
        retention[s.id]=z.metrics?.[retentionKey()]??null;
        areas[s.id]={signed:z.metrics?.signedArea??null,clipped:z.metrics?.clippedArea??null,valid:z.ok,code:z.code};
      }
      list.push({...w,movingEdge:edge==="left"?a:b,retention,areas,allowScale:mode!=="shape"&&!!c?.allowed,allowed:!!c?.allowed,
        leaders:c?.ranking?.leaders||[],nearLeaders:c?.ranking?.nearLeaders||[],leaderChanged:c?.leaderChanged??null,
        nearLeaderChanged:c?.nearLeaderChanged??null,tauB:c?.tauB??null,reasons:c?.reasons||[]});
    }
    const firstBlocked=list.findIndex(z=>!z.allowed);
    const head=list[0], prefix=firstBlocked<0?list:list.slice(0,firstBlocked);
    const disjoint=(a,b)=>!!a?.length&&!!b?.length&&!a.some(x=>b.includes(x));
    const getFirst=rows=>mode==="shape"?rows.slice(1).find(x=>disjoint(head?.leaders,x.leaders)):rows.find(x=>x.leaderChanged===true);
    const getFirstNear=rows=>mode==="shape"?rows.slice(1).find(x=>disjoint(head?.nearLeaders,x.nearLeaders)):rows.find(x=>x.nearLeaderChanged===true);
    p.firstNominal=getFirst(prefix)?.movingEdge??null;
    p.firstNear=getFirstNear(prefix)?.movingEdge??null;
    p.unresolvedPrefix=firstBlocked>=0&&list.slice(firstBlocked+1).some(x=>x.allowed)&&
      (p.firstNominal===null||p.firstNear===null);
    state.sweep=list;state.sweepWorking=false;setAvailable();
    if(!list.length)$("sweep-note").textContent=t("scanNoEval");else renderSweep();
  } catch(e) {
      if(state.sweepParams===p) {
        invalidateSweep(); $("sweep-note").textContent=t("scanNoEval");
      }
    }
  }
  function compactAnalysis(a, mode, item, remaining) {
    const {ok,code,issues,flags,window,domain,referenceWindow,reference,metrics,gaps,gapLimitNm,medianStepNm}=a;
    let processed=null, processedOmission=null;
    if(a.processed?.wavelengths?.length) {
      if(a.processed.wavelengths.length>remaining.count) processedOmission="report_point_cap_exceeded";
      else {
        const pointSet=mode==="clipped"?
          E.analyze(item,{...options(window,referenceWindow,"shape"),negativeMode:"clipped"}).processed:a.processed;
        if(pointSet&&pointSet.wavelengths.length<=remaining.count) {
          processed=pointSet;remaining.count-=pointSet.wavelengths.length;
        } else processedOmission="report_point_cap_exceeded_or_unavailable";
      }
    } else processedOmission=code==="ok"?"not_available":code;
    return {ok,code,issues,flags,window,domain,referenceWindow,reference,metrics,gaps,gapLimitNm,medianStepNm,processed,processedOmission};
  }
  function reportParams() {
    const ls=selected(); const c=state.compare;
    const cap={count:300000};
    const summary=c?{allowed:c.allowed,mode:c.mode,reasons:c.reasons,ranking:c.ranking,referenceRanking:c.referenceRanking,
      leaderChanged:c.leaderChanged,nearLeaderChanged:c.nearLeaderChanged,tauB:c.tauB,eligibility:c.eligibility,
      idealWindowOnly:true,absoluteBrightnessClaim:false}:null;
    return {schema:"fluorotracebench-report/v1",application:"FluoroTraceBench",version:VERSION,engineVersion:E?.VERSION,timeUtc:new Date().toISOString(),language:state.lang,
      parameters:{wavelengthAnalysisUnit:"nm",window:state.window,enteredWindow:{start:$("window-start").value,end:$("window-end").value},
        reference:range(ls,true),plotViewport:state.view,negativeAreaMode:negative(),normalizationPlotOnly:normalize(),baseline:"none (source handling preserved)",
        gapRule:"engine default (exported per trace; no extrapolation or known-gap bridging)",measuredPeaksOnly:true,comparisonMode:cmpMode(),
        integration:"piecewise-linear trapezoids; zero clipping at interpolated zero crossings for clipped area",nondestructive:true,
        processedPointScope:"Requested valid analysis windows only, in nm, no resampling; original ordinate units without plot scaling; clipped mode inserts any required zero crossings. Outside-window points are omitted. Source files are needed for reanalysis. Total cap: 300000 exported points."},
      spectra:ls.map(s=>({id:s.id,originalId:s.originalId,label:s.label,kind:s.kind,sourceFile:s.provenance?.sourceFile||s.provenance?.source,sourceSheet:s.provenance?.sourceSheet||s.provenance?.sheet,
        pointCount:s.wavelengths.length,provenance:s.provenance,metadata:s.metadata,importIssues:s.issues||[],
        plotNormalization:state.plotted.find(p=>p.s.id===s.id)?.normalization??null,
        analysis:state.analysis.find(q=>q.s.id===s.id)?compactAnalysis(state.analysis.find(q=>q.s.id===s.id).a,negative(),s,cap):null})),
      imports:{warnings:state.issues},comparison:summary,sweep:state.sweepParams?{...state.sweepParams,rows:state.sweep}:null};
  }
  function csvSafe(v) {
    if(v===null||v===undefined)return "";
    if(typeof v==="number")return finite(v)?String(v):"";
    if(typeof v==="boolean")return String(v);
    let s=String(v);
    if(/^[\s\uFEFF]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
  }
  const toCSV=(rows)=>"\ufeff"+rows.map(r=>r.map(csvSafe).join(",")).join("\r\n")+"\r\n";
  function metricCSV() {
    const map=Object.fromEntries(state.analysis.map(i=>[i.s.id,i.a]));
    const header=["software_version","spectrum_id","source_spectrum_id","label","kind","source_file","source_sheet","source_doi","source_wavelength_unit","source_intensity_unit",
      "window_start_nm","window_end_nm","reference_start_nm","reference_end_nm","peak_nm","peak_source_value","fwhm_nm","fwhm_status","signed_area","clipped_area",
      "signed_retained_fraction","clipped_retained_fraction","display_primary_area","baseline","plot_normalization","plot_normalization_denominator","valid","qc_codes","source_scale","comparison_allowed"];
    return toCSV([header,...selected().map(s=>{
      const a=map[s.id]||{},m=a.metrics||{},p=state.plotted.find(q=>q.s.id===s.id);
      return [VERSION,s.id,s.originalId,s.label,s.kind,s.provenance.sourceFile||s.provenance.source,s.provenance.sourceSheet||s.provenance.sheet,s.metadata.paperDoi||s.metadata.paper_doi||s.provenance.paperDoi,
        s.metadata.wavelengthUnit,s.metadata.intensityUnit,state.window?.start,state.window?.end,a.referenceWindow?.start,a.referenceWindow?.end,m.peakNm,m.peakValue,
        m.fwhm,m.fwhmStatus,m.signedArea,m.clippedArea,m.signedRetention,m.clippedRetention,negative(),"none",normalize(),p?.normalization?.factor,
        a.ok??false,[a.code,...(a.issues||[]).map(x=>x.code),...(a.flags||[])].filter(Boolean).join("; "),s.metadata.scale,!!state.compare?.allowed];
    })]);
  }
  function sweepCSV() {
    const ps=state.sweepParams;
    const h=["software_version","mode","negative_area","moving_edge","step_nm","reference_start_nm","reference_end_nm","window_start_nm","window_end_nm","spectrum_id","label",
      "retained_fraction","signed_area","clipped_area","valid","qc_code","comparison_allowed","leaders","near_leaders","leaders_disjoint_vs_ref","tau_b"];
    return toCSV([h,...state.sweep.flatMap(r=>selected().map(s=>[VERSION,ps.mode,ps.areaMode,ps.edge,ps.step,ps.reference.start,ps.reference.end,r.start,r.end,s.id,s.label,r.retention[s.id],
      r.areas[s.id]?.signed,r.areas[s.id]?.clipped,r.areas[s.id]?.valid,r.areas[s.id]?.code,r.allowed,r.leaders.join(";"),r.nearLeaders.join(";"),r.leaderChanged,r.tauB]))]);
  }
  function exportImage() {
    const p=state.plot, s=$("plot"),ls=selected();
    if(!p||!ls.length)throw new Error(t("emptyHead"));
    const out=svgEl("svg",{"font-family":"Arial, 'PingFang SC', 'Noto Sans CJK SC', sans-serif",role:"img"});
    const H_PADDING=53;
    const minW=Math.max(820,p.W);
    const magnify=Math.min(1.8,minW/p.W);
    const bodyHeight=Math.ceil(p.H*magnify);
    const body=svgEl("g",{transform:`translate(${(minW-p.W*magnify)/2} ${H_PADDING}) scale(${magnify})`});
    // Preserve Unicode code points; allow a full em per glyph in CJK labels.
    const lines=(txt,chars=Math.floor((minW-54)/13))=>{
      const charsArray=Array.from(txt);
      return Array.from({length:Math.ceil(charsArray.length/chars)},(_,i)=>charsArray.slice(i*chars,(i+1)*chars).join(""));
    };
    for(const n of s.children) if(!n.hasAttribute("data-ui-only")&&n.localName!=="title")body.append(n.cloneNode(true));
    const details=[`FluoroTraceBench ${VERSION} · ${t("windowAxis")}: ${interval(state.window)}`,
      `${t("normMode")}: ${t(normalize()==="none"?"obsScale":normalize()==="peak"?"peakScale":"areaScale")}; ${t("negativeMode")}: ${t(negative()==="signed"?"signedOption":"clippedOption")}`];
    const legends=[];
    for(const d of ls) {
      const n=state.plotted.find(q=>q.s.id===d.id)?.normalization;
      const prov=d.provenance.sourceFile||d.provenance.source||"";
      const doi=d.metadata.paperDoi||d.metadata.paper_doi||d.provenance.paperDoi||"";
      const txt=[d.label,prov,doi, (normalize()!=="none"&&n? t("denominator")+"="+f(n.factor):"")].filter(Boolean).join(" · ");
      lines(txt).forEach((text,i)=>legends.push({text,color:i===0?d.color:null}));
    }
    const footer=[t("noBaseline")+" · "+t("reportMeta"),state.compare?.allowed&&cmpMode()!=="shape"?t(cmpMode()==="absolute"?"supportedCal":"supportedRaw"):t("noBrightness")];
    const tail=footer.flatMap(line=>lines(line));
    const H=H_PADDING+bodyHeight+legends.length*15+tail.length*16+24;
    out.setAttribute("width",String(minW));out.setAttribute("height",String(H));out.setAttribute("viewBox",`0 0 ${minW} ${H}`);
    out.append(svgEl("title",{},t("title")),svgEl("desc",{},[...details,...footer].join("\n")),
      svgEl("rect",{x:0,y:0,width:minW,height:H,fill:"#fbfdfd"}));
    out.append(svgEl("text",{x:14,y:20,"font-size":14,fill:"#19343c","font-weight":"bold"},details[0]),
      svgEl("text",{x:14,y:41,"font-size":10.5,fill:"#466068"},details[1]),body);
    let y=H_PADDING+bodyHeight+13;
    for(const l of legends) {
      if(l.color)out.append(svgEl("rect",{x:14,y:y-8,width:8,height:8,fill:l.color}));
      out.append(svgEl("text",{x:27,y,"font-size":10.5,fill:"#284c50"},l.text));y+=15;
    }
    for(const line of tail) {out.append(svgEl("text",{x:14,y,"font-size":10,fill:"#44575c"},line));y+=16;}
    return {svg:new XMLSerializer().serializeToString(out),width:minW,height:H};
  }
  function download(blob,name) {
    const url=URL.createObjectURL(blob),a=el("a"); a.href=url;a.download=name;
    a.style.display="none";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    $("export-status").textContent=t("exportFinished")+" "+name;
  }
  function exportFile(type) {
    const stem="FluoroTraceBench";
    if(type==="csv")download(new Blob([metricCSV()],{type:"text/csv;charset=utf-8"}),stem+"-metrics.csv");
    else if(type==="sweep")download(new Blob([sweepCSV()],{type:"text/csv;charset=utf-8"}),stem+"-sweep.csv");
    else if(type==="json")download(new Blob([JSON.stringify(reportParams(),null,2)+"\n"],{type:"application/json"}),stem+"-parameters.json");
    else {
      try {
        const a=exportImage(),blob=new Blob([a.svg],{type:"image/svg+xml;charset=utf-8"});
        if(type==="svg"){download(blob,stem+"-plot.svg");return;}
        const im=new Image(),url=URL.createObjectURL(blob);
        im.onerror=()=>{URL.revokeObjectURL(url);$("export-status").textContent=t("exportFailed")+" SVG";};
        im.onload=()=>{
          try {
            const canvas=el("canvas"),quality=Math.min(2,Math.sqrt(16e6/(a.width*a.height)),16384/Math.max(a.width,a.height));
            canvas.width=Math.max(1,Math.round(a.width*quality));canvas.height=Math.max(1,Math.round(a.height*quality));
            const ctx=canvas.getContext("2d");ctx.fillStyle="#fbfdfd";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
            canvas.toBlob(b=>{if(b)download(b,stem+"-plot.png");else $("export-status").textContent=t("exportFailed")+" PNG";},"image/png");
          } catch(e) {$("export-status").textContent=t("exportFailed")+" "+e.message;}
          finally {URL.revokeObjectURL(url);}
        };
        im.src=url;
      } catch(e) {$("export-status").textContent=t("exportFailed")+" "+e.message;}
    }
  }
  function bind() {
    $("import-button").onclick=()=>$("file-input").click();
    $("file-input").addEventListener("change",e=>{
      const f=Array.from(e.currentTarget.files||[]);
      e.currentTarget.value="";
      if(f.length)importFiles(f);
    });
    const drop=$("drop-zone");
    const fileDrag=e=>Array.from(e.dataTransfer?.types||[]).includes("Files");
    drop.addEventListener("dragenter",e=>{ if(!fileDrag(e))return;e.preventDefault();state.dragCounter++;drop.classList.add("is-dragging"); });
    drop.addEventListener("dragover",e=>{ if(!fileDrag(e))return;e.preventDefault(); e.dataTransfer.dropEffect="copy"; });
    drop.addEventListener("dragleave",e=>{ if(!fileDrag(e))return;e.preventDefault();state.dragCounter=Math.max(0,state.dragCounter-1);if(!state.dragCounter)drop.classList.remove("is-dragging"); });
    drop.addEventListener("drop",e=>{ e.preventDefault();state.dragCounter=0;drop.classList.remove("is-dragging");if(e.dataTransfer?.files?.length)importFiles(e.dataTransfer.files); });
    document.addEventListener("dragover",e=>{if(fileDrag(e))e.preventDefault();});
    document.addEventListener("drop",e=>{if(fileDrag(e))e.preventDefault();});
    $("load-demo").onclick=$("empty-demo").onclick=demo;
    $("import-template").onclick=()=>download(new Blob(["wavelength_nm,synthetic_A,synthetic_B\n450,0,0\n475,1,0.5\n500,0.5,1\n525,0,0\n"],{type:"text/csv;charset=utf-8"}),"FluoroTraceBench-synthetic-template.csv");
    $("empty-catalog").onclick=()=> {
      const d=$("catalog-details");d.open=true;d.scrollIntoView({block:"nearest"});state.catalog?.open?.();
    };
    $("toggle-all").onclick=()=>{
      const v=state.spectra.some(s=>!s.visible);for(const s of state.spectra)s.visible=v;afterSelection(true);
    };
    $("undo-remove").onclick=()=>{
      const undo=state.undoRemoved;
      if(!undo||state.loading)return;
      state.undoRemoved=null;
      state.spectra.splice(undo.index,0,undo.item);
      if(!state.window&&undo.window)setWindow(undo.window);
      afterSelection(true);
      $("remove-"+undo.item.id)?.focus();
    };
    $("clear-all").onclick=()=>{const d=$("clear-dialog");if(typeof d.showModal==="function")d.showModal();else d.setAttribute("open","");};
    $("clear-close").onclick=$("clear-cancel").onclick=()=>closeDialog("clear-dialog");
    $("clear-confirm").onclick=()=>{
      ++state.requestToken;
      state.undoRemoved=null;
      for(const id of ["meta-title","meta-source","meta-fields","sweep-head","sweep-body"])replace($(id));
      state.spectra=[]; state.issues=[];state.loading=false;state.drag=null;state.dragCounter=0;state.metaId=null;state.seq=0;state.importNotice=null;
      for(const id of ["import-status","export-status","plot-readout","sweep-note"])$(id).textContent="";
      $("file-input").value="";
      $("normalization").value="none";$("negative-mode").value="signed";$("compare-mode").value="shape";$("sweep-edge").value="left";$("sweep-step").value="10";
      drop.classList.remove("is-dragging");$("plot").classList.remove("is-dragging");
      for(const id of ["metadata-dialog","clear-dialog"])closeDialog(id);
      $("catalog-details").open=false;state.catalog?.unmount?.();state.catalog=null;mountCatalog();reportIssues();afterSelection(true);
    };
    $("meta-close").onclick=$("meta-cancel").onclick=()=>closeDialog("metadata-dialog");
    $("metadata-dialog").addEventListener("change",e=>{if(e.target.id==="meta-wavelengthUnit")$("meta-verify-unit").checked=false;});
    $("metadata-form").addEventListener("submit",saveMeta);
    for(const id of ["metadata-dialog","clear-dialog"]) {
      const dialog=$(id);
      dialog.addEventListener("click",e=>{
        const r=dialog.getBoundingClientRect();
        if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeDialog(id);
      });
    }
    $("language-toggle").onclick=()=>{state.lang=state.lang==="en"?"zh-CN":"en";languages();reportIssues();renderAll();renderSweep();};
    $("reset-window").onclick=()=>{
      const d=range(selected(),true);
      if(!d){statusWindow();return;}
      setWindow(d);parseWindowFields();statusWindow();invalidateSweep();renderPlot();renderMetrics();
    };
    for(const id of ["window-start","window-end"])$(id).addEventListener("input",()=>{
      state.window=parseWindowFields();statusWindow();invalidateSweep();renderPlot();renderMetrics();
    });
    $("normalization").onchange=()=>{invalidateSweep();updateChartData();renderPlot();renderLegend();renderMetrics();};
    for(const id of ["negative-mode","compare-mode"])$(id).onchange=()=>{invalidateSweep();renderMetrics();};
    for(const id of ["sweep-edge","sweep-step"])$(id).onchange=invalidateSweep;
    $("run-sweep").onclick=runSweep;
    $("cancel-sweep").onclick=()=>{invalidateSweep();$("sweep-note").textContent=t("sweepCanceled");$("run-sweep").focus({preventScroll:true});};
    $("export-sweep").onclick=()=>exportFile("sweep");
    for(const fmt of ["csv","json","svg","png"])$("download-"+fmt).onclick=()=>exportFile(fmt);
    $("reset-view").onclick=()=>{state.view=range(selected());renderPlot();};
    $("zoom-in").onclick=()=>viewZoom(.7);
    $("zoom-out").onclick=()=>viewZoom(1/.7);
    $("pan-left").onclick=()=>moveView(-.22);
    $("pan-right").onclick=()=>moveView(.22);
    const graph=$("plot");
    graph.addEventListener("wheel",e=>{
      if(!state.plot||e.deltaY===0)return;
      const v=chartCoords(e),p=state.plot;
      if(v.x<p.x0||v.x>p.x1||v.y<p.y0||v.y>p.y1)return;
      e.preventDefault();
      viewZoom(e.deltaY<0?.82:1/.82,clamp((v.x-p.x0)/(p.x1-p.x0),0,1));
    },{passive:false});
    graph.addEventListener("pointerdown",onPointerDown);
    graph.addEventListener("pointermove",onPointerMove);
    graph.addEventListener("pointerup",e=>endDrag(e));
    graph.addEventListener("pointercancel",e=>endDrag(e,true));
    graph.addEventListener("lostpointercapture",e=>{if(state.drag?.id===e.pointerId)endDrag(e);});
    graph.addEventListener("pointerleave",()=>{if(!state.drag)renderLegend();});
    graph.addEventListener("keydown",e=>{
      const k=e.target.dataset?.handle;
      if(k&&state.window&&["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) {
        e.preventDefault();const d=range(selected());
        const val=e.key==="Home"?d.start:e.key==="End"?d.end:state.window[k]+(e.key==="ArrowLeft"?-1:1)*(e.shiftKey?5:1);
        moveHandle(k,val);invalidateSweep();renderMetrics();return;
      }
      if(e.target===graph&&e.key==="+"||e.target===graph&&e.key==="-"){e.preventDefault();viewZoom(e.key==="+"?.7:1/.7);}
    });
    if(typeof ResizeObserver==="function")new ResizeObserver(()=>renderPlot()).observe(graph);
    else globalThis.addEventListener("resize",renderPlot);
  }
  function init() { languages();bind();mountCatalog();renderAll(); }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true});else init();
})();
