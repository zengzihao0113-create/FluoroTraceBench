# FluoroTraceBench · fluorescence window analysis

**Which trace has the largest area, and does that result depend on the wavelength range?** Open a numerical spectrum in a local browser, move the boundaries, then save the plot, values and settings. No account, server or installation needed for analysis.

[Open the app · 在线使用](https://zengzihao0113-create.github.io/FluoroTraceBench/) · [Offline download and full source with tests](https://github.com/zengzihao0113-create/FluoroTraceBench/releases/tag/v0.1.0-rc.3)

**0.1.0-rc.3** · Maintainer Zihao Zeng

载入 BPBBT 示例，选择「同设置原表信号」，把积分范围从 890–1400 nm 改成 1000–1400 nm。面积最大的曲线从含水量 95% 变为 70%。结果只适用于这组记录的信号，不能据此判断材料的绝对亮度。

## Try one change in a minute

1. Open the app in a desktop browser. Select **Load the real BPBBT example**.
2. Under **Window metrics → Comparison mode**, select **Matched source signal**. At **890–1400 nm**, the 95% water trace has the largest recorded area.
3. Set **Window start** to **1000 nm**. Now the 70% water trace leads. The ratio of the two signed areas (95% / 70%) changes from **1.1363 to 0.8933**.

![An automated offline browser run moves the lower boundary from 890 to 1000 nm and changes the leading BPBBT trace](BPBBT.gif)

*Edited browser capture, not a timed user test. Data: [Gao et al., Fig. 1e (2019)](https://doi.org/10.1038/s41467-019-10056-9), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), extracted and re-plotted. [Attribution and changes](DATA_ATTRIBUTION.md).*

One molecule, eleven solvent conditions. These are areas under recorded signals in arbitrary units, **not** intrinsic brightness, quantum yield or detector performance. Try **Shared calibrated scale**: the example lacks calibration evidence, so the software blocks that ranking.

## Bring a table

- Try the [synthetic template](import_template_synthetic.csv) or [BPBBT values-only XLSX](BPBBT_author_values.xlsx). A wide table has wavelength first, then one intensity column per trace. A re-imported table of numbers does **not** inherit the built-in example's measurement evidence.
- CSV, TXT, TSV, DAT and supported visible, values-only XLSX sheets are accepted. Save text as UTF-8 or UTF-16 with a byte-order mark. Check wavelength units and measurement settings; do not invent missing evidence. No formula evaluation, image digitization, vendor binary conversion or excitation–emission matrix analysis.
- Use retained fractions for spectral shape when input scales differ. Plot normalization does not change source areas. Missing coverage, a truncated peak or ambiguous half-height crossings can make a result unavailable.
- Download **Metrics CSV** and **Parameters & evidence JSON** alongside PNG or SVG. The JSON can include raw values and filenames. Check it before sharing. Reloading clears the working session.

The local application does not upload files or use analytics. Opening a paper link contacts its publisher. A web host could log page visits separately. This starter contains one attributed example study, not a general fluorescence database.

## Source and credit

This branch contains the static application. For the build scripts, bilingual guides and tests, download the release asset ending in **-source.zip**. For a self-contained HTML file, choose **-offline.zip**.

Code and original documentation use the [MIT license](LICENSE). Cite [the software version](CITATION.cff) and [experimental data](DATA_ATTRIBUTION.md) separately. Development, documentation and automated validation used AI assistance.
