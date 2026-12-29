# 模型演出配置迁移与验包

运行时仍使用 local/assets/actor-profiles.json 的 version 1 与 cards，不依赖审核文件。每个卡号对应一份完整配置，增量同卡整项替换。不能假设未写的字段会从上一包自动补齐。

## 迁移

在项目根目录运行。旧版和候选可传完整包目录，或仅供历史对照的配置文件。两个输入均为完整卡表。若增量仅含少量卡，应先在独立副本按卡号整项覆盖，得到完整候选后再比对。

    node tools/profile-audit.mjs ../Old ../Candidate --report ../diff.json --draft ../pending.json --inherit ../suggest.json

- 同卡身份字段为 aura、auraColor、trailColor。建议文件只补候选缺少的值，不跨卡借色，不擅改已有值，不补回整张已删除的卡。
- 借模字段为 baseModel、pitch、tint。借模换独立模型自动记录解除借模，禁止遗留旧借模字段。传包目录时按实体模型检查来源和路由冲突。仅传 JSON 无法判断实际模型是否存在。
- 其余字段随模型审定，包括 attack、contact、color、span、lift、material、entry、origin、reach、range。不得用旧模型尺寸覆盖新模型。未知字段、非法值、冲突路由或不兼容继承直接失败。
- 比较覆盖新旧卡号与字段的并集。新增合法字段正常通过，从独立改借模需要审批。删除或改值逐项审批。草案不等于已批准。即使生成建议文件，退出码仍反映原候选。输出文件不可覆盖。建议文件需先复核再应用到新副本。

例如旧卡 901 使用借模和 dark_aura。改成独立模型后，同卡保留原光效和两项颜色，移除借模字段是正例。仅写 attack、contact、color 会丢失光效，是反例。若新模型自带尺寸，移除原 span 的审定格式如下，null 表示缺失。

    {"version":1,"decisions":[{"id":"901","field":"span","from":5,"to":null,"reason":"新网格已按实测主体尺寸定标，复测通过"}]}

    node tools/profile-audit.mjs ../Old ../Candidate --decisions ../approved.json --report ../review.json --lock-out ../next-lock.json

前后值、卡号、字段和非空理由必须精确对应，拒绝重复、过期和多余审批。这里只校验审定内容，不验证审核人员身份。生成新指纹要求旧配置对应程序当前基准且候选是完整包。新指纹只输出到新文件，需复核差异、审批来源和实测结果后在独立代码分支更新 tools/profile-lock.json。不能用候选自行声明可信。指纹仅包含卡号和规范化字段摘要，不含素材。真实台账与差异文件留在协作目录。

## 发布检查

在项目根目录执行以下命令。第一条检查源码和常规回归，第二条单独检查待发布的完整素材包。请将路径替换为本次实际解压的 Pack 目录。

    npm run check
    npm run check:pack -- ../Pack

完整包检查包含演出配置、模型解码、定标、精修路径和已安装赛道。定标独立构造原始第零帧，巡航时的高度偏移只用于游戏中的动作。若校验失败，先核实模型、选区和加载路径，保留已批准的尺寸和摘要。

只检查模型或对照增量时仍可使用以下命令。

    node tools/check-actors.mjs ../Candidate
    node tools/check-actors.mjs ../Old ../Overlay

带 pack.json、定标目录或外部定标台账时，以程序内受审卡表核对最终生效的整卡配置。增量测试通过后仍要检查完整发布目录。缺少发布标志的散装模型检查不能代替发布验包。定标表、网格、精修路径仍按原校验执行。旧包运行兼容与新包发布验收是两个独立要求。

运行 node tools/check.mjs 包含迁移正反例。静态验包不证明效果实际可见，仍需复核普通巡航、守备、无效与退场。
