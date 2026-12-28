---
title: 永续合约资金费率的多周期可预测性
date: 2026-11-23 21:57:25
categories: [数据分析]
description: 用 1,896 个代币、超过 360 万条结算记录，检验历史费率、基差和持仓量能否改善未来 8 小时至 7 天的资金费率预测。
---

**Funding Spy 离线研究报告 · 2026 年 11 月 23 日**<br>
**数据快照** 2026-11-22 12:18:36 UTC · **预测周期** 8、24、48、72、168 小时，初始回测另含下次结算

## 摘要

本研究以已结算资金费率为主要输入，预测单腿永续的累计资金费率及跨市场双永续的累计费率差。研究依次比较了原有 Anchor 与 Pulse、简单收缩与稳健规则、跨代币训练的 LightGBM、价格和持仓量增量特征，以及模型组合。冻结的条件中位数 LightGBM 及其分周期混合规则，在逐小时同样本比较的 15 个结构与周期格中均取得最低 MAE。相对第一轮各周期的优胜规则，单腿 24h、48h 的全量窗口 MAE 分别下降 **5.70%、5.99%**，双永续五个周期下降 **1.98%–4.05%**。改善分布于多个代币，但幅度存在集中。RMSE 与方向命中率各有优胜模型，尤其双永续 8h 的 LightGBM 方向命中率低于 Anchor Funding Reversion。历史成交价格与 OI 在部分样本上有局部增量，尚未形成跨时段、跨对照的稳定优势。模型组合在现货对冲 24h、48h 有进一步改善，证据来自较短的留出区间。文中所有回测指标衡量资金费率预测，交易成本后收益需要另行验证。

## 1. 研究问题与文献

1. **资金费率是否可预测，以及期限会不会改变答案？** Inan 在 Binance 和 Bybit 的 BTC 样本中研究下次资金费率，以双自回归（DAR）预测条件均值。论文分别选择 DAR(4) 和 DAR(6)，采用滚动或扩展窗口的准极大似然估计，比较了 21 至 105 次结算的估计窗。Funding Spy 将阶数扩展到 1、4、6，并在多代币、多交易所和累计结算目标上重测。AR 的历史基础可追溯至 Yule，DAR 的条件均值与条件方差结构来自 Ling。 [Inan，Predictability of funding rates](https://doi.org/10.1016/j.irfa.2026.105464) · [Yule，1927](https://doi.org/10.1098/rsta.1927.0007) · [Ling，2004](https://doi.org/10.1111/j.1467-9868.2004.00432.x) · [Ling，2007](https://www3.stat.sinica.edu.tw/statistica/j17n1/j17n18/j17n18.html)
2. **持续性对累计费率有多大作用？** Bonacorsi 的 *Certified Alpha Capacity: Statistical Arbitrage When Learning Takes Time* 附录以无截距 AR(1) 衡量费率冲击的持续性，所查阅版本的事件样本用了 540 次事前结算。Pulse v4 借鉴该零截距衰减形式，回测沿用平台的滚动窗口和可用性规则。论文的事件面板、证据累积和经济寿命框架也提示，预测改善和扣除成本后的经济价值应分别衡量。 [Bonacorsi，v2 资金费率附录](https://arxiv.org/html/2610.01115v2#S9)
3. **直接预测累计值是否有效？** 递推法逐次预测结算后求和，直接法对每个期限单独拟合累计结果。绝对误差以条件中位数为最优点预测，平方误差则对应条件均值。跨序列合并训练可以共享统计信息。本文的历史模板与 LightGBM 采用直接法，树模型的权重和结构按验证集冻结。 [Marcellino、Stock 与 Watson，直接与递推 AR](https://collaborate.princeton.edu/en/publications/a-comparison-of-direct-and-iterated-multistep-ar-methods-for-fore/) · [Gneiting，点预测的评价](https://arxiv.org/abs/0912.0902) · [Montero-Manso 与 Hyndman，跨序列训练](https://arxiv.org/abs/2008.00444) · [Ke 等，LightGBM](https://papers.neurips.cc/paper/2017/hash/6449f44a102fde848669bdd9eb6b76fa-Abstract.html)
4. **交易价格与 OI 是否增加预测信息？** 永续合约定价理论和交易所的资金费率规则给出了检验价格基差的依据。成交收盘价形成的基差是代理变量，与交易所计算采用的指数、冲击价和溢价指数有差异。公开流动性研究给出 OI 和费率的同时相关证据，本文另检验历史 OI 对未来费率的样本外增量。 [Ackerer、Hugonnier 与 Jermann，永续合约定价](https://arxiv.org/abs/2310.11771) · [Binance 资金费率规则](https://www.binance.com/en/support/faq/detail/360033525031) · [CCData，永续流动性报告第 4 节](https://resources.cryptocompare.com/asset-management/13710/1727949668129.pdf) · [Bybit，OI 字段和单位](https://bybit-exchange.github.io/docs/v5/market/open-interest)

以下将论文给出的**模型形式**、项目代码实现的**固定规则**和验证集选出的**权重**分别标明。Anchor 的半衰期、回归系数、Pulse 的通用训练窗及 LightGBM 的树参数均可追溯到本项目实现或实验配置。

## 2. 数据、预测目标与评分

### 2.1 数据和样本设计

初始快照包含 **1,896 个代币、32,230 个目录市场、9,947 个有结算历史的市场、3,617,681 条结算事件**。初始回放涉及 **28,295 个候选双永续配对**及 **11,707,165 个市场小时**。先以 8 个代币试跑并通过校验，后对冻结快照全量回放。初始汇总的共同样本计数、分数合法性及模型拟合引用校验全部通过。目录市场、历史市场、配对和可评分窗口各有自己的计数口径。 [初始运行证据](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-common.json) · [回放程序](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/initial-replay-methods.txt) · [初始公开报告](https://funding-forecast-backtest.smallyu.chatgpt.site/)

| 阶段 | 时间及抽样 | 主要对照 |
|---|---|---|
| 初始 9 模型回放 | 2025-11-14 至 2026-11-22 UTC，逐市场使用可用历史；结构内共同窗口 | 零预测、末次费率延续 |
| 第一轮纯费率 | 8–9 月选优，10 月 1 日起测试，4h 起点网格；另跑互不重叠窗口及 24 代币 DAR 对照 | 按验证集锁定的旧模型，另列测试期表现最好的旧模型 |
| 第二轮纯费率 | 3 月至 8 月 1 日训练，8–9 月选优，10 月 1 日起测试；互斥散列桶复核 | 第一轮逐结构、逐期限优胜规则 |
| 全量及 20 配置同样本 | 10 月 1 日至快照，所有满足规则且结局已结算的整点预测窗口 | 第一轮冠军、两项简易对照和其他可用模型 |
| 价格 / OI | 主要在 9 月选优，10 月起测试；分别使用覆盖可比的行情与 OI 子集 | 同批重训纯费率、冻结纯费率；另做滚动或互斥桶复查 |
| 模型组合 | 10 月内拟合并选规则，冻结后用 11 月 1 日起两个起点互斥的桶测试 | 冻结 LightGBM、10 月各指标最好的原始模型或对照 |

预测起点记作 <i>t</i>，期限为 <i>H</i>。单腿目标为 <i>t</i> 后到 <i>t</i> + <i>H</i> 内真实结算之和。现货 + 永续为有兼容现货市场的单腿子集，现货腿的资金费率为零。双永续直接评价空腿累计费率减多腿累计费率。快照目录用于筛配对，未来实际结算记录只用于构造并认证标签。初始版可使用快照里的报价周期；后续纯费率实验从最新三个已结算时间推断结算节奏。跨轮实验的同名模型应在各自共同样本内比较。 [第一轮设计](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-methods.txt) · [第二轮设计](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/methods.txt) · [同样本回放设计](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/methods.txt)

### 2.2 统计口径

| 指标 | 定义及解释 |
|---|---|
| MAE | 平均绝对预测误差。按窗口加权，另算每个代币等权的版本 |
| RMSE | 误差平方均值的平方根，对大错更敏感 |
| 方向命中率 | 同样本回放以实际绝对值大于 0.1 bp 的窗口为分母。预测也需越过 0.1 bp 且同号才算命中。零预测的方向命中率由此为 0% |
| 相对 MAE 降幅 | 100 × (1 − MAE<sub>新</sub> / MAE<sub>对照</sub>) |
| 有符号偏差 | 平均预测值减平均实际值。正负偏差可抵消，因此与 MAE 一起解读 |

误差以基点（bp）计量。**1 bp = 0.01 个百分点**，例如 34.403 bp 等于 **0.34403 个百分点**的累计费率 MAE。按 168h 为一周做简单年化，约合 17.9 个年化百分点的误差尺度，年化口径需与页面报价的计算方式一致。多个预测窗口可能共享结算，逐条数目会高估独立信息量。研究用配对时间区块重抽样衡量误差差值，纯费率主实验采用两周移动区块，另用非重叠起点和未参与训练的代币复核。各区间是逐项估计。 [Künsch，时间序列区块自助法](https://doi.org/10.1214/aos/1176347265) · [全量区间和分组](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-full/full-window-summary.csv)

## 3. 模型、对照及参数来源

### 3.1 原有模型与对照

| 组别 | 模型 | 预测规则、参数及来源 |
|---|---|---|
| 对照 | 零预测 | 每个窗口给出 0 bp。双永续对应两腿累计费率相抵的朴素假设。由实验固定 |
| 对照 | 末次费率延续 | 每次未来结算沿用最新已结算费率，按推断结算次数累计。双永续逐腿求和再做差。由实验固定 |
| Anchor | Anchor Baseline | 用最近 168 小时的历史小时费率水平计算 EWMA，半衰期 6h。预测期维持这个平滑水平，逐小时累加。属于指数加权基线，具体窗口与衰减来自项目规则 |
| Anchor | Anchor Funding Reversion | 双永续专用。各腿当前费率水平相对自身 Anchor 水平的偏离按每小时 φ = 0.65 衰减，累加后两腿相减。<i>H</i> 小时的单腿表达式为 Hb + (ℓ − b)φ(1 − φ<sup>H</sup>) / (1 − φ)。固定系数来自项目规则 |
| Pulse | v2 | 带截距 AR(1)，对滚动结算序列以 OLS 拟合。下一期预测为 c + φr<sub>t</sub> |
| Pulse | v2-4 / v2-6 | AR(4) / AR(6)，以样本均值为中心拟合滞后系数，检验稳定性，以各期递推预测生成累计值 |
| Pulse | v3 / v3-4 / v3-6 | DAR(1/4/6)，均值用中心化的滞后费率，方差随滞后费率偏离的平方变化，联合拟合。条件方差参与参数估计，表中评分的是递推均值。4、6 阶有 Inan 论文依据，1 阶为项目对照 |
| Pulse | v4 | 零截距 AR(1)，OLS 估计并要求 0 &lt; φ &lt; 1，未来费率逐结算衰减向零。形式借鉴 Bonacorsi，滚动训练窗与系数有效性条件来自项目 |

AR(<i>p</i>) 的 <i>p</i> 表示回看最近 <i>p</i> 次结算。对 DAR，形式可以写作 r<sub>t</sub> = μ + ∑<sub>i=1</sub><sup>p</sup> φ<sub>i</sub>(r<sub>t−i</sub> − μ) + ε<sub>t</sub>√[ω + ∑<sub>i=1</sub><sup>p</sup> α<sub>i</sub>(r<sub>t−i</sub> − μ)²]。七个 Pulse 版本用各市场原生结算节奏，滚动拟合最多取 240 次结算，最低 32 次。历史不足或拟合失效时按回放实现使用后备估计。Anchor 的“保持不变”指未来维持预测时已经算好的 EWMA 水平；“末次费率延续”维持最新单条观测值。Anchor Calibrated Reversion Fixed 与 Rolling、以及其他历史发报模型未列入约定的 9 模型比较。 [Roberts，几何移动平均](https://doi.org/10.1080/00401706.1959.10489860) · [同样本回放说明](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/methods.txt)

### 3.2 第一轮纯费率候选

| 候选 | 参数与依据 |
|---|---|
| Anchor 收缩 25%、50%、75% | **保留**原 Anchor 点预测的 0.25、0.50、0.75。原预测 40 bp 时，25% 版本给出 10 bp。三档为项目固定网格 |
| 稳健均值回归 | 逐小时限制极端创新对状态的影响，阈值为近期离散度的 3 倍，离散度下限为 0.03 bp/h。估计快慢两条水平线，半衰期分别为 6h、48h。未来快慢差以 12h 半衰期衰减。截尾与稳健估计思想相关，具体阈值和半衰期来自实验实现 |
| 状态门控回归 | 快慢水平同号且快水平绝对值大于一半近期离散度时，保留稳健均值回归预测的 75%。其余状态保留 25%。状态判别与权重来自项目规则 |
| 历史窗口中位数 | 最多取 13 个已完整结算、互不重叠的同长度历史窗口，直接用累计值中位数。13 由实验固定，中位数与 MAE 的损失选择来自统计理论 |
| 条件中位数 | 在以上历史窗中按起点快水平取最接近的 5 个，使用这些累计结果的中位数。双永续直接使用费率差。合格历史不足 5 窗时，中位数系列回退到半强度 Anchor |
| 稳健回归 + 条件中位数 | 稳健均值回归与条件中位数各占一半，再整体乘 0.75。相当于两模型各占 37.5%、零预测占 25%。权重由项目候选规则固定 |

阈值和窗口是可重放的研究设定，第一轮在 8–9 月按结构及期限选优。 [Huber，稳健估计](https://doi.org/10.1214/aoms/1177703732) · [Gneiting，绝对损失与中位数](https://arxiv.org/abs/0912.0902) · [Biau 与 Patra，近邻分位数预测](https://arxiv.org/abs/0908.2503) · [第一轮规则](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-methods.txt) · [第一轮锁定选择](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-locked-models.json)

### 3.3 第二轮候选与冻结的 Pulse v5

**加权历史类比**最多使用 24 个已成熟、互不重叠的历史窗。样本年龄按 21 天半衰期衰减，并乘相似度权重 1 / (1 + d²)。距离来自标准化的快水平与快慢差，取历史累计结果的加权中位数。合格窗不足 5 个时回退到第一轮条件中位数。各数字均为实验设定。 [第二轮候选定义](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/methods.txt)

**LightGBM 条件中位数**按目标类型和期限单独训练，将多个合约或配对的样本合并。输入只有已结算费率及由结算时间推断的周期。特征包括当前费率、快慢水平、离散度、成熟的 8/24/72/168h 历史累计值和已有规则的预测。按 S = H × max(σ, 0.25|f|, 0.25|s|, 0.025) 缩放预测目标，其中水平量单位为 bp/h。用 <i>S</i> 给标准化损失加权并以训练样本的第 99 百分位封顶。配对有符号特征按历史费率状态统一朝向，预测后恢复原朝向。 [第二轮方法和模型工件](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/methods.txt) · [LightGBM 4.6.0 参数](https://lightgbm.readthedocs.io/en/v4.6.0/Parameters.html) · [Koenker 与 Bassett，分位数回归](https://doi.org/10.2307/1913643)

| 树配置 | 叶子上限 | 深度 | 最小叶样本 | 其他固定参数 |
|---|---:|---:|---:|---|
| Small | 15 | 4 | 160 | 分位数 0.5，150 轮，学习率 0.05，特征采样 0.9，最大分箱 63，L2 = 2 |
| Large | 31 | 6 | 120 | 同 Small |

验证集搜索 Small、Large 与第一轮优胜规则的 25%、50%、75%、100% 树模型占比，并比较旧规则 0.75 倍、1.25 倍的幅度调整。新候选需在验证集至少改善 1% MAE 才替代旧规则。冻结后得到如下组合。十条预测分支共享研究方法和训练流程，现货配对复用单腿分支。 [验证网格](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/validation-grid.csv) · [冻结配置](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/locked.json)

| 周期 | 单腿 / 现货 + 永续 | 永续 + 永续 |
|---|---|---|
| 8h | 75% Large + 25% Pulse v4 | 100% Large |
| 24h | 100% Large | 75% Small + 25% Anchor 收缩 50% |
| 48h | 100% Large | 75% Small + 25% 稳健回归与条件中位数组合 |
| 72h | 100% Large | 75% Large + 25% 稳健回归与条件中位数组合 |
| 168h | 100% Large | 75% Large + 25% 稳健回归与条件中位数组合 |

## 4. 纯费率回测结果

### 4.1 初始回测及零预测诊断

下表为原始 9 模型中各格最低 MAE，与该格同样本上的零预测并列。下次结算的期限随市场结算节奏变化，所以另列。 [初始共同样本指标](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-common.json)

| 周期 | 现货 + 永续最佳原模型 | MAE（bp） | 零预测（bp） | 双永续最佳原模型 | MAE（bp） | 零预测（bp） |
|---|---|---:|---:|---|---:|---:|
| 下次结算 | Pulse v4 | 0.789 | 1.100 | — | — | — |
| 8h | Pulse v4 | 1.495 | 2.097 | Anchor Funding Reversion | 1.280 | 1.365 |
| 24h | Anchor Baseline | 4.526 | 5.846 | Anchor Funding Reversion | 3.582 | **3.553** |
| 48h | Anchor Baseline | 9.534 | 11.046 | Anchor Funding Reversion | 7.118 | **6.395** |
| 72h | Anchor Baseline | 14.668 | 15.923 | Anchor Funding Reversion | 10.645 | **8.958** |
| 168h | Pulse v4 | 34.403 | **33.476** | Pulse v4 | 23.558 | **17.806** |

双永续 **24h** 的 2,476 万个共同窗口中，实际费率差绝对值低于 1 bp 的占 **45.9%**，低于 5 bp 的占 **84.0%**；Anchor Funding Reversion 有 **53.6%** 的窗口预测绝对值超过实际。分解相对零预测的 MAE 差，方向相反的窗口贡献 **+0.626 bp**，同号且预测幅度超过实际两倍的窗口贡献 **+0.489 bp**，其余同号或持平组抵消 **1.261 bp**。结论是实际差值集中在小幅区间，同时方向反转与幅度过大吃掉了模型在其他窗口的收益。 [双永续误差分解](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-zero-decomposition.csv)

双永续 **168h** 时，绝对实际差低于 1 bp 的占比降至 **13.6%**，低于 5 bp 的占 **36.4%**。Pulse v4 相对零预测多出的 **5.752 bp** MAE，主要由反号组的 **+3.885 bp** 与同号但幅度超过实际两倍组的 **+3.833 bp** 贡献。长周期的零预测优势主要体现为规避这些大错。 [双永续误差分解](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-zero-decomposition.csv)

### 4.2 两轮纯费率研发

第一轮与各格在验证期选定的旧模型比较。第二轮与对应的第一轮优胜规则比较。下表均为相对 MAE 降幅，正值表示下降。两轮的抽样和有效窗口有差异，百分比按各自对照计算。 [第一轮结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-results.csv) · [第二轮主桶](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/holdout.csv) · [第二轮确认桶](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/confirmation.csv)

| 目标 / 轮次 | 8h | 24h | 48h | 72h | 168h |
|---|---:|---:|---:|---:|---:|
| 单腿 · 第一轮 | −0.08% | 8.03% | 14.54% | 20.14% | 28.45% |
| 双永续 · 第一轮 | 8.40% | 11.41% | 9.81% | 9.56% | 6.89% |
| 单腿 · 第二轮主桶 | 9.43% | 6.65% | 6.41% | 3.91% | 3.29% |
| 单腿 · 第二轮确认桶 | 10.42% | 6.15% | 6.46% | 4.21% | 3.20% |
| 双永续 · 第二轮主桶 | 3.95% | 4.29% | 4.02% | 3.81% | 4.62% |
| 双永续 · 第二轮确认桶 | 3.14% | 4.02% | 4.04% | 3.76% | 4.89% |

第一轮胜出规则为单腿 8/24/48h 的稳健均值回归、单腿 72/168h 的状态门控回归、双永续 8/24h 的 Anchor 收缩 50%、双永续 48/72/168h 的稳健回归与条件中位数组合。按研究预设的 5% 降幅、代币等权改善和区块区间要求，第一轮共有 9/10 格通过，单腿 8h 未通过，非重叠复核维持此模式。24 个代币的 DAR 审计将 DAR(1/4/6) 加入对照，单腿与双永续 24–168h 的 8 格仍通过。单腿 8h 与双永续 8h 未达门槛。第二轮追加训练至 9 月 1 日作为敏感度实验，在复用的留出段维持 MAE 改善。 [第一轮非重叠检验](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-nonoverlap-results.csv) · [DAR 审计](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-dar-audit-results.csv) · [DAR 全模型指标](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-dar-audit-model-grid.csv) · [第二轮扩展训练结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/expanded.csv)

### 4.3 二十配置逐小时同样本比较

图中每列为一个固定预测期限。颜色按同结构与同期限的名次着色，格内展示指标绝对值。每个结构和期限按所有适用模型的共同窗口计分。热力图为从存档 CSV 渲染的静态 PNG。 [同样本互动报告](https://funding-forecast-backtest.smallyu.chatgpt.site/compare/) · [图表底表](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/summary.csv)

![图 1。二十配置在三种结构、五个周期的 MAE 热力图](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/figures/mae.png)

*图 1。冻结 LightGBM 在 15 格全部排名第一。*

![图 2。二十配置在三种结构、五个周期的 RMSE 热力图](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/figures/rmse.png)

*图 2。Anchor 收缩规则赢得多数 RMSE 格；双永续 168h 的 RMSE 最低值来自零预测，为 78.883 bp，LightGBM 为 80.111 bp。*

![图 3。二十配置在三种结构、五个周期的方向命中率热力图](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/figures/direction.png)

*图 3。双永续 8h 方向以 Anchor Funding Reversion 的 70.57% 领先；24–168h 四格均由稳健均值回归领先。*

| 结构 | 8h 窗口数 | 24h | 48h | 72h | 168h | 代币范围 |
|---|---:|---:|---:|---:|---:|---:|
| 单腿永续 | 6,725,817 | 6,479,127 | 6,138,194 | 5,820,889 | 4,639,944 | 1,675–1,861 |
| 现货 + 永续 | 5,716,043 | 5,513,044 | 5,236,700 | 4,980,908 | 4,034,768 | 1,081–1,109 |
| 永续 + 永续 | 16,531,675 | 15,596,379 | 14,423,693 | 13,408,333 | 9,957,412 | 989–1,011 |

以现货 + 永续 48h 为例，LightGBM 的 MAE / RMSE / 方向为 **9.492 bp / 62.808 bp / 83.10%**，Anchor Baseline 为 **11.657 bp / 73.492 bp / 80.78%**，当格 RMSE 冠军 Anchor 收缩 50% 为 **59.456 bp**。以永续 + 永续 48h 为例，LightGBM 的 MAE **6.231 bp**，低于 Anchor 收缩 25% 的 **6.502 bp**；后者的 RMSE **31.187 bp** 低于 LightGBM 的 **31.985 bp**。稳健均值回归在该格方向最高，为 **71.66%**。七种原 Pulse 中，v4 在两个对冲结构的五个周期均取得最低 MAE 与 RMSE。 [同样本完整指标](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/summary.csv)

### 4.4 全量窗口与代币集中度

方向列使用同一批可评分窗口，括号为方向命中率变化（百分点）。最后一列按各格剔除净改善贡献最大的十个代币后重算。 [全量逐项及区块区间](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-full/full-window-summary.csv)

| 结构与期限 | MAE 旧 → 新（bp） | 降幅 | RMSE 旧 → 新（bp） | 方向旧 → 新 | 剔除前十后 MAE 降幅 |
|---|---:|---:|---:|---:|---:|
| 单腿 24h | 5.171 → 4.876 | 5.70% | 34.897 → 34.145 | 82.69% → 82.49%（−0.20） | 4.95% |
| 单腿 48h | 10.158 → 9.550 | 5.99% | 61.814 → 60.298 | 81.85% → 81.89%（+0.04） | 4.44% |
| 双永续 8h | 1.336 → 1.310 | 1.98% | 7.866 → 8.249 | 65.61% → 62.23%（−3.37） | 1.59% |
| 双永续 24h | 3.493 → 3.384 | 3.12% | 18.756 → 18.766 | 66.29% → 68.82%（+2.53） | 2.63% |
| 双永续 48h | 6.459 → 6.231 | 3.53% | 32.408 → 31.985 | 70.23% → 70.77%（+0.54） | 2.91% |
| 双永续 72h | 9.147 → 8.852 | 3.22% | 43.868 → 43.230 | 70.36% → 70.41%（+0.05） | 2.52% |
| 双永续 168h | 19.510 → 18.720 | 4.05% | 83.617 → 80.111 | 69.50% → 69.65%（+0.15） | 2.60% |

单腿 24h 和 48h 分别有 **1,255/1,837** 和 **1,078/1,788** 个代币的 MAE 改善。贡献前十个代币分别占两格净改善的 **25.4%、35.7%**；双永续 168h 的对应占比为 **46.3%**。剔除前十后七格仍改善，剔除前五十后仍改善 **0.85%–3.99%**。等权代币 MAE 七格均下降，未参与训练的代币子集也在七格下降。双永续 8h 的方向和 RMSE 则同时变差，这一格最清楚地体现了损失目标之间的取舍。 [全量逐项及代币拆分](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-full/full-window-summary.csv)

## 5. 价格与 OI 的增量实验

### 5.1 历史成交价格

行情样本使用已收盘并至少滞后 1 小时的小时线，每腿要求连续 24 小时收益可构造。特征包括多期限收益、波动、振幅，并在可匹配现货子集加入同交易所、同标的及同报价币的现货收益和对数基差。合约单位统一，匹配样本排除绝对基差超过 log(1.25) 的记录。对照包含同训练样本纯费率 LightGBM、逐项加入永续/现货/基差的同参 LightGBM、原冻结的纯费率模型。树模型使用 150 轮、0.05 学习率、31 叶上限、深度 6、叶内最少 120 个样本、63 个分箱、L2 为 2，特征比例设为 1.0。另用平滑绝对损失与 L2 约束的线性模型检查规格，固定平滑常数 0.05、L2 系数 0.0003，每格使用同一随机种子限制到最多 40,000 条训练数据。市场价主样本单腿约 **85.2 万**、双永续 **99.3 万**条按期限计数的记录；可匹配现货子集分别为 **42.2 万、43.3 万**条。两个数据范围有重叠。 [价格方法](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/methods.txt) · [覆盖表](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/coverage.csv) · [线性规格结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/linear-ablation.csv)

| 可匹配现货的双永续样本 | 对同样本重训纯费率 · 主桶 / 确认桶 | 对冻结纯费率 · 主桶 / 确认桶 |
|---|---:|---:|
| 48h，加入永续、现货及基差 | +1.73% / +1.35% | −1.79% / −1.37% |
| 168h，加入永续、现货及基差 | +1.01% / +0.93% | −2.33% / −1.55% |

全市场价样本对冻结基准的最佳主桶降幅为单腿 72h 的 **0.56%**，确认桶为 **0.37%**。可匹配现货子样的验证期选定方案，在主桶和确认桶的全部十格均落后冻结纯费率。结论限于所测试的成交价、代理基差、特征与覆盖期。 [价格消融明细](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/ablation.csv) · [价格确认桶](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/confirmation.csv)

### 5.2 历史持仓量

OI 快照覆盖 **9 家交易所、4,300 个市场、2,949,093 条小时记录**。主测试包含 **776 个代币、436,941 条预测记录**，确认桶 **436,116 条**。特征用至少滞后 2h 的同单位 OI 计算 1/4/8/24/72/168h 对数变化、24h 变化波动和短期变化加速度。24 小时两端变化超过十倍的窗口排除。价格和 OI 都可用的交集比较四组输入，包含纯费率、费率 + 价格、费率 + OI、三者并用。各 OI 树模型沿用价格消融实验的同一组 LightGBM 参数。研究还以数据库抓取时间约束另设 **57,140** 条当时已入库的测试窗口。 [OI 方法与样本](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/oi/methods.txt) · [OI 逐格结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/oi/ablation.csv)

| 对照与目标 | 10 月起主测试 MAE 降幅 | 11 月滚动留出降幅 |
|---|---:|---:|
| 单加 OI，双永续 24h，对同样本重训纯费率 | +1.00% | −0.29% |
| 单加 OI，双永续 72h，对同样本重训纯费率 | +2.70% | −0.71% |
| 在价格外追加 OI，双永续 72h | +2.52% | −1.18% |
| 在价格外追加 OI，双永续 168h | +2.24% | −0.25% |

对上一轮冻结纯费率模型，单加 OI 的主测试十格 MAE 均高 **1.14%–7.02%**，价格与 OI 并用高 **1.32%–9.30%**。确认桶、11 月滚动留出和当时已入库的 OI 子样本同样未形成相对冻结模型的优势。数据库补录时间和市场覆盖变化是解释边界，抓取时间字段也无法完整重建之后被更正的值。 [OI 覆盖与消融](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/oi/methods.txt)

## 6. 冻结模型的组合实验

组合使用二十配置的同一窗口预测值。候选包括等权平均与中位数、按五个家族去重后等权或倒数名次加权、前三家族、全模型排名、加权中位数与方向加权投票。综合名次按 MAE / RMSE / 方向的 **40% / 30% / 30%** 加权。另拟合非负且权重和为 1 的 MAE、MSE 组合，轻度正则约束靠近冻结 LightGBM，每次拟合最多取 45,000 个样本。组合法有预测组合文献依据，具体家族、目标比重、75/25 混合和优化约束是本项目设定。10 月选定规则后冻结到 11 月测试。两桶共 **2,009,630 条**按预测周期计数的记录，主桶 1,684 个代币，确认桶 1,667 个，现货子集与单腿有重叠。 [预测组合文献](https://www.sciencedirect.com/science/article/pii/S0169207022001480) · [组合方法与切分](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/methods.txt)

- **现货 + 永续 24h、48h**，拟合 MAE 的组合相对冻结 LightGBM 降低 MAE **5.38%、3.88%**，确认桶下降 **6.79%、4.92%**。剔除贡献最大的五个代币，主桶仍平均减少 **0.130、0.176 bp**。 [组合结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/results.csv) · [代币集中度](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/asset-concentration.csv)
- **75% 冻结 LightGBM + 25% 综合排名组合**，两个桶内都同时改善 MAE、RMSE 和方向的格数为现货配对 **5/5**、双永续 **4/5**、单腿 **5/5**。 [组合结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/results.csv)
- **双永续 8h 的方向投票**将计分命中率从 **63.03% 提至 73.98%**，同时越过预测阈值的覆盖率从 **75.46% 提至 90.88%**。在共同触发的窗口，LightGBM 与方向投票分别命中 **83.98%、83.99%**。表观改善主要来自覆盖增加。168h 的方向投票提升约 **1.96 个百分点**，MAE 上升 **7.31%**。 [方向覆盖分解](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/direction-decomposition.csv) · [组合结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/results.csv)

## 7. 结论与证据边界

1. **以累计费率 MAE 衡量，冻结 LightGBM 是这批同样本回测的优胜方案。** 全量窗口复核支持单腿 24/48h 和双永续五个周期的改善，剔除主要贡献代币后仍成立。这表明累计误差改善横跨多个代币，且在这一快照上优于原有 Anchor、AR 和 DAR。
2. **方向和幅度对应不同问题。** Anchor Funding Reversion 在短端双永续方向更强，稳健均值回归在双永续 24–168h 方向领先，收缩 Anchor 能控制一部分大幅错误。对于双永续 168h，LightGBM 的方向命中率 **69.65%** 基于越过实际阈值的窗口，约 **30.35%** 未命中，包含预测未越过阈值的情况。这个比例也不等同于任一阈值策略的亏损比例。
3. **弱信号的可用性取决于误差与经济门槛。** 当预计收到的净费率接近误差尺度与总成本，小幅优势可能在实现时消失。报告只预测资金费率成分。交易评估需按当时可成交报价、手续费、价差、滑点、借贷及换仓成本重建门槛，并单列阈值触发覆盖率、触发后命中率和净收益。
4. **加入普通历史价格与 OI 的证据弱于现有纯费率信号。** 两类特征各有局部优势，跨时段或与冻结模型比较时没有稳定复现。组合在现货 24/48h 的留出改善值得记录，11 月测试日历较短，尤其 168h 有效独立周期很少。
5. **上线一致性与预测效果分开记录。** 冻结的 LightGBM 及混合权重对应 Pulse v5 发报方案。历史回放与线上推理的一致性验收验证工程实现，成熟后的线上预测效果需要新数据评价。

同一冻结快照多轮使用，10–11 月虽晚于各自训练和选参期，也被前一轮分析过。主桶和确认桶起点互斥，仍共享行情与部分实际结算。回填、更正、结算节奏变更、缺失与目录覆盖可能带来时点偏差。候选众多，最佳格子的区块区间没有做全表多重比较校正。研究结论适用于本快照、模型规则和实际可比较样本。

## 附录 A. 证据与复现

| 数据或工件 | 内容 |
|---|---|
| [初始共同样本](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-common.json) · [零预测分解](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/original-zero-decomposition.csv) | 快照清单、全量计数、各基线和原有模型的共同样本指标 |
| [第一轮全部候选](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-model-grid.csv) · [第一轮主结果](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/round1-results.csv) | 第一轮锁定选择与完整模型网格 |
| [第二轮锁定配置](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-round2/locked.json) · [全量七格复核](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/only-full/full-window-summary.csv) | 验证集选出的树规格、混合占比与全量复核指标 |
| [同样本总表](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/summary.csv) | 全部模型、期限与结构的 MAE、RMSE、方向分母及命中率 |
| [逐资产 CSV 下载页](https://funding-forecast-backtest.smallyu.chatgpt.site/compare/) | 分代币结果，可合计追溯窗口和模型表现 |
| [价格证据](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/price/ablation.csv) · [OI 证据](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/oi/ablation.csv) · [组合证据](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/ensemble/results.csv) | 价格和 OI 消融明细及组合结果 |
| [绘图脚本](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/render_figures.py) | 读取同样本 CSV 并生成 PNG。可通过 `FUNDING_REPORT_CJK_FONT` 指定本机中文字体路径 |

资金费率原始冻结文件为 `snapshot.tsv.gz`，SHA-256 为 `f410bc3668dacbc5e467cc95e38dff5adac88c1e8e9388524bb09c38926c2aa7`。工作区保留可重放程序及冻结模型。本文提供各阶段的方法说明及汇总结果。公开对照页提供汇总与分币结果，原始快照和逐起点值保存在离线证据中。 [原始回放说明](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/initial-replay-methods.txt) · [同样本复跑说明](https://ai.smallyu.net/2026/11/23/funding-rate-forecast-backtest/evidence/matched/methods.txt)
