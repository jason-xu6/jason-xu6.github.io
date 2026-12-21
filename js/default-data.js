/**
 * Bundled default snapshot matching data/site-data.json (used as offline/file:// fallback).
 */
window.DEFAULT_SITE_DATA = {
  "site": {
    "brandName": "XG LABS",
    "brandSub": "XIANGGOU.STUDIO",
    "tagline": "AI × 3D 实时交互工程实验室",
    "email": "contact@xianggou.studio",
    "wechatNote": "上线前可在后台上传微信二维码图片替换此处",
    "wechatQrDataUrl": "",
    "xianglookName": "XiangLook",
    "xianglookUrl": "https://xianglook.com",
    "xianglookLive": false,
    "filingNote": "ICP 备案审核中，正式域名暂处于非公开内测状态。如需抢先体验实装 3D 课件与后台演示，可通过邮箱或微信联系预约测试通道。",
    "version": "V2.1 // WEBGL",
    "fontPreset": "engineering",
    "githubRepo": "jason-xu6/jason-xu6.github.io"
  },
  "sections": {
    "hero": {
      "enabled": true,
      "navLabel": "工作台",
      "eyebrow": "WEBGL 2.0 × AI // SPATIAL ENGINEERING"
    },
    "xianglook": {
      "enabled": true,
      "navLabel": "XiangLook",
      "eyebrow": "02 / FLAGSHIP PLATFORM",
      "title": "XiangLook：在线 3D 交互课件与交付平台",
      "desc": "面向教学与培训场景的标准化 3D 互动课件库，打开浏览器即可试玩、课堂演示与采购交付。"
    },
    "solutions": {
      "enabled": true,
      "navLabel": "定制方案",
      "eyebrow": "03 / VERTICAL SOLUTIONS",
      "title": "面向高价值场景提供 3D 定制",
      "desc": "复用同一套轻量化 WebGL 引擎与 AI 交互管线，支持随时新增业务模块并快速交付上线。"
    },
    "labs": {
      "enabled": true,
      "navLabel": "实验样板",
      "eyebrow": "04 / LIVE WEBGL INDEX",
      "title": "互动实验样板索引",
      "desc": "悬停或点击左侧目录预览工程蓝图与规格，一键载入顶部全屏 WebGL 舞台实时拆解。"
    },
    "workflow": {
      "enabled": true,
      "navLabel": "交付流程",
      "eyebrow": "05 / OPTICAL PIPELINE",
      "title": "工程化交付轨道",
      "desc": "从资产接入到多端上线验收，每一步均以可量化性能与视觉指标闭环。"
    },
    "contact": {
      "enabled": true,
      "navLabel": "商务对接",
      "eyebrow": "06 / CONTACT & BRIEF",
      "title": "双通道商务对接",
      "desc": "标准课件采购与定制开发分流响应，一键生成规范需求工单。"
    }
  },
  "hero": {
    "eyebrow": "WEBGL 2.0 × AI // SPATIAL ENGINEERING",
    "titleLine1": "让复杂结构，",
    "titleLine2": "在浏览器中实时拆解。",
    "lead": "XG LABS 打造实时 3D 交互引擎与 AI 场景化交付管线。旗下产品 XiangLook 提供在线 3D 课件试用与采购，同时面向教育、医疗与工业制造提供高精度交互定制。",
    "primaryCta": "试用 XiangLook 3D 课件 ↗",
    "secondaryCta": "预约 B 端项目定制 ↓",
    "metrics": [
      { "value": "60 FPS", "label": "NATIVE GLSL SHADERS" },
      { "value": "≤ 1.6 MB", "label": "DRACO WEB PAYLOAD" },
      { "value": "AI-NATIVE", "label": "CONTEXTUAL INSPECTOR" }
    ]
  },
  "xianglook": {
    "badgeDomain": "XIANGLOOK.COM",
    "lead": "让抽象原理告别静态 PPT，直接升级为可旋转、可剖切、可 AI 互动的实时 3D 交付课件。",
    "image": "assets/xianglook-stage.webp",
    "imageBadge": "OPTICAL CUTAWAY // INTERACTIVE ENGINE",
    "ctaPrimary": "前往 xianglook.com 体验 ↗",
    "ctaSecondary": "获取机构试用方案",
    "specs": [
      { "key": "01 即开即用", "value": "纯 Web 轻量化交付，兼容电脑、平板与智慧黑板，零客户端安装门槛。" },
      { "key": "02 深度交互", "value": "支持分层剖切、轴向爆炸拆解、光学扫描标注与 AI 场景化讲解。" },
      { "key": "03 商业闭环", "value": "支持在线试用验证效果、单课/机构采购及基于既有引擎的二次定制扩展。" }
    ],
    "stages": [
      { "step": "01", "label": "检索选课", "title": "按学科与业务场景精准检索 3D 课件", "desc": "老师、培训师与机构采购方可按学科分类、教学难点和适用终端快速筛选，每门课件均附结构预览与课时说明。" },
      { "step": "02", "label": "在线 3D 实操", "title": "浏览器免安装试玩与 AI 实时辅助讲解", "desc": "无需下载安装插件，直接拖拽旋转、剖切拆解并触发交互引导，让决策者在下单前亲眼验证教学效果。" },
      { "step": "03", "label": "交付部署", "title": "单课采购、机构授权与二次定制扩展", "desc": "支持个人/团队在线开通使用，也面向高校、职校与企业提供私有化部署包、数据接口对接及专属内容定制。" }
    ]
  },
  "solutions": [
    {
      "id": "sol-edu",
      "code": "MOD.01",
      "sector": "EDUCATION / SIMULATION",
      "title": "高校 / 职教 AI+3D 实训课件",
      "image": "assets/solution-edu.webp",
      "imageAlt": "暗黑工业风格 6 轴教学机械臂与全息青色 CAD 行星齿轮分解渲染图",
      "body": "面向高危、高成本、难观摩实验，提供 WebGL 实操仿真、AI 场景感知助教引导、全流程自动评分与平台数据对接。",
      "deliverables": "WebGL / 平台对接 / 软著模板",
      "cycle": "3–6 周",
      "enabled": true
    },
    {
      "id": "sol-med",
      "code": "MOD.02",
      "sector": "MEDICAL / VISUALIZATION",
      "title": "医学示教 / 3D 医患沟通系统",
      "image": "assets/solution-med.webp",
      "imageAlt": "磨砂烟熏玻璃质感三维心脏解剖剖面与青色流体光束、橙色断层扫描环渲染图",
      "body": "覆盖 3D 解剖示教、口腔/医美/康复 3D 方案可视化沟通、药械作用机理交互演示，严格定位为非诊断可视化工具。",
      "deliverables": "H5 / iPad / 私有化部署",
      "cycle": "2–5 周",
      "enabled": true
    },
    {
      "id": "sol-ind",
      "code": "MOD.03",
      "sector": "INDUSTRIAL / DIGITAL MANUAL",
      "title": "工业装备 3D 选型与拆装手册",
      "image": "assets/solution-ind.webp",
      "imageAlt": "钛金属航空涡轮与行星齿轮箱沿橙色激光中轴线爆炸拆解渲染图",
      "body": "将制造企业现有 CAD 图纸轻量化上云，结合 AI 解析 PDF 文档，生成浏览器 3D 售前选型器与多语言海外售后拆装指引。",
      "deliverables": "CAD 轻量化 / 多语言 / 扫码直看",
      "cycle": "2–4 周",
      "enabled": true
    }
  ],
  "labs": [
    {
      "id": "lab-01",
      "code": "LAB-01",
      "webglModelId": "lab-01",
      "name": "双级精密行星涡轮核心",
      "shortName": "涡轮",
      "sector": "工业装备",
      "status": "LIVE WEBGL",
      "statusType": "ready",
      "schematic": "gear",
      "tags": ["工业装备", "爆炸拆解", "机构啮合"],
      "summary": "36 段平滑曲面金属外壳与 14 齿高速太阳涡轮核心，实时演示轴向与径向爆炸拆解、光栅扫描及单件 AI 参数解构。",
      "specs": { "partsCount": "08 PARTS", "delivery": "WEBGL / GLSL", "loadTarget": "< 1.6 MB", "cycle": "2–4 周定制" },
      "enabled": true,
      "parts": [
        { "id": "P-01", "name": "外齿圈壳体 (Outer Shroud)", "material": "40Cr 调质合金钢 · 倒角剖切", "desc": "承载整个行星系统的外边界与内啮合基准面，通过 250° 机械剖切直观展示内部运动包络。", "difficulty": "装配难点在于内齿廓与三个行星轮中心距的同轴公差控制，若偏心超过 0.05mm 将引起啮合偏载和异响。", "examPoint": "考点 01：齿圈固定时，行星架输出与太阳轮输入同向减速，传动比 i = 1 + Z_r / Z_s。" },
        { "id": "P-02", "name": "太阳涡轮核心 (Sun Rotor)", "material": "20CrMnTi 渗碳淬火 · 14T", "desc": "位于中心的高速动力输入核心，实时驱动外围 3 颗行星轮同步公转与自转，承受最高热交变应力。", "difficulty": "太阳轮齿根弯曲疲劳强度是首要校核指标；高转速工况下润滑油道与齿面修形直接决定寿命。", "examPoint": "考点 02：功率分流特性使太阳轮承受 3 倍交变载荷，适合配合 X-RAY 透视演示力流分配。" },
        { "id": "P-03", "name": "行星轮 A (Planet A)", "material": "20CrMnTi 精密磨齿 · 10T", "desc": "绕中心轴公转并绕销轴自转，在太阳轮与外齿圈之间分担三分之一切向载荷。", "difficulty": "三颗行星轮必须满足邻接条件与同心条件，装配时须对齐齿顶相位记号防止卡滞。", "examPoint": "考点 03：均载机构装配条件 (Z_s + Z_r) / N_p ∈ 整数。" },
        { "id": "P-04", "name": "行星轮 B (Planet B)", "material": "20CrMnTi 精密磨齿 · 10T", "desc": "与行星轮 A/C 呈 120° 均匀分布，对称受力抵消太阳轮径向不平衡力。", "difficulty": "滚针轴承游隙过小会造成温升咬死，过大则加剧动态回程间隙。", "examPoint": "考点 04：对称分布消除径向力，解释行星机构为何扭矩密度显著高于定轴齿轮箱。" },
        { "id": "P-05", "name": "行星轮 C (Planet C)", "material": "20CrMnTi 精密磨齿 · 10T", "desc": "构成封闭力学平衡三角的第三枚行星轮，实现低背隙、高刚性连续扭矩传递。", "difficulty": "现场排故可通过振动频谱对比三颗行星轮啮合频率，快速定位单个齿面点蚀。", "examPoint": "考点 05：反向受载时齿面切换接触侧产生的间隙即为精密减速器回差（Backlash）。" },
        { "id": "P-06", "name": "行星架总成 (Carrier)", "material": "QT500-7 球墨铸铁 + 淬火销轴", "desc": "串联三根行星轮销轴并作为减速端动力输出载体，扭转刚度决定系统动态响应。", "difficulty": "销轴孔位置度误差会导致三轮载荷不均，工业级通常采用一次装夹五轴镗孔。", "examPoint": "考点 06：行星架输出转速满足 Willis 相对运动方程，是理论力学与机械原理核心衔接点。" },
        { "id": "P-07", "name": "高速输入主轴 (Drive Shaft)", "material": "42CrMo 精密阶梯磨削", "desc": "连接伺服电机与太阳轮花键，传递高转速扭矩并承受联轴器轻微角向偏摆。", "difficulty": "键槽过渡圆角处的应力集中是疲劳断裂高发区，需要建立直观空间受力认知。", "examPoint": "考点 07：阶梯轴定位轴肩与退刀槽作用分析，以及先装轴环再压轴承的工艺顺序。" },
        { "id": "P-08", "name": "精密端盖法兰 (End Cap)", "material": "6061-T6 阳极氧化铝", "desc": "密封润滑油脂并保护内部传动组件免受粉尘侵入，预留同心定位止口。", "difficulty": "止口配合控制轴承轴向预紧量，拆解演示中应按对角线顺序松开紧固螺栓。", "examPoint": "考点 08：典型机械密封结构（骨架油封、O 型圈静密封）与点检周期。" }
      ]
    },
    {
      "id": "lab-02",
      "code": "LAB-02",
      "webglModelId": "lab-02",
      "name": "双层真空热力学剖面",
      "shortName": "真空",
      "sector": "物理课件",
      "status": "LIVE WEBGL",
      "statusType": "ready",
      "schematic": "vessel",
      "tags": ["物理课件", "剖面交互", "热传导阻断"],
      "summary": "多层车削平滑曲面剖面模型，结合光学激光扫描面与 X-RAY 透视，直观拆解传导、对流与辐射三重阻断机制。",
      "specs": { "partsCount": "06 PARTS", "delivery": "HTML5 / LMS", "loadTarget": "< 1.1 MB", "cycle": "1–3 周交付" },
      "enabled": true,
      "parts": [
        { "id": "P-01", "name": "304 外层壳体 (Outer Shell)", "material": "SUS304 不锈钢 · 0.5mm", "desc": "承担结构保护与外观质感，与内胆在杯口激光封焊形成密封双层夹腔。", "difficulty": "常见误区是“外壳越厚越保温”，实际隔热核心在夹层真空度。", "examPoint": "考点 01：不锈钢本身导热较强，杯口焊接桥接处是主要漏热薄弱点。" },
        { "id": "P-02", "name": "高真空夹层区 (Vacuum Barrier)", "material": "残余气压 < 10⁻² Pa", "desc": "抽除内外胆之间空气分子，大幅切断气体热传导与热对流两条传热路径。", "difficulty": "微孔漏气导致冷空气回填时，保温性能会断崖下降且外壁发烫。", "examPoint": "考点 02：真空可阻断传导与对流，但无法阻断电磁波形式的热辐射。" },
        { "id": "P-03", "name": "镀铜热辐射层 (Copper Shield)", "material": "高纯镀铜膜 · 发射率 ≈ 0.04", "desc": "镜面反射层将内部红外热辐射反射回杯内，阻断最后一条散热路径。", "difficulty": "无 3D 分层拆解时，绝大多数学生会忽略热辐射贡献。", "examPoint": "考点 03：低发射率金属表面如何抑制辐射传热。" },
        { "id": "P-04", "name": "316L 内胆 (Inner Liner)", "material": "SUS316L 医用级不锈钢", "desc": "直接接触液体，具备更高耐腐蚀与抗氯离子点蚀能力。", "difficulty": "区分 304 与 316L 钼元素差异及其在酸碱环境中的耐蚀行为。", "examPoint": "考点 04：工程材料选型为何对接触介质部件采用更高等级牌号。" },
        { "id": "P-05", "name": "硅胶密封圈 (Gasket)", "material": "LSR 液态硅胶 · -40~230℃", "desc": "压合杯口与杯盖，阻断液体泄漏与顶部热蒸汽对流散失。", "difficulty": "密封圈老化开裂会让散热速率提高 3 倍以上。", "examPoint": "考点 05：热对流在开口容器中占主导，密封结构贡献显著。" },
        { "id": "P-06", "name": "绝热螺纹杯盖 (Thermal Lid)", "material": "食品级 PP + 发泡隔热芯", "desc": "延长热量向外传导路径，降低顶部开口区域散热损耗。", "difficulty": "杯口散热通常占整杯损失 50% 以上。", "examPoint": "考点 06：改进 24h 保温应优先优化杯盖绝热而非单纯加厚外壁。" }
      ]
    },
    {
      "id": "lab-03",
      "code": "LAB-03",
      "webglModelId": "lab-03",
      "name": "圆锥曲线与光学截面推演",
      "shortName": "几何",
      "sector": "学科教学",
      "status": "LIVE WEBGL",
      "statusType": "ready",
      "schematic": "conic",
      "tags": ["学科教学", "光学截面", "空间几何"],
      "summary": "高细分平滑圆锥实体与信号橙激光斜切平面，抬升上截体即可零遮挡观测钴蓝椭圆交线轨迹。",
      "specs": { "partsCount": "06 PARTS", "delivery": "WEB / 智慧黑板", "loadTarget": "< 0.8 MB", "cycle": "1–2 周交付" },
      "enabled": true,
      "parts": [
        { "id": "P-01", "name": "空间参考架 (Datum Frame)", "material": "正交笛卡尔坐标基准", "desc": "提供稳定三维空间锚点，旋转视角时保持清晰 X/Y/Z 轴向感。", "difficulty": "缺乏参照时学生在平面黑板上极易产生空间翻转错觉。", "examPoint": "考点 01：空间直角坐标系下圆锥母线与截平面法向量关系。" },
        { "id": "P-02", "name": "上圆锥截体 (Upper Frustum)", "material": "40 段平滑圆锥体", "desc": "被激光平面切出的上半部分，滑动 EXPLODE 即可垂直抬升揭露截面。", "difficulty": "平面图无法同时交代背面轮廓，“切开即看”极大降低理解门槛。", "examPoint": "考点 02：比较截平面倾角与半顶角大小，区分椭圆/抛物线/双曲线。" },
        { "id": "P-03", "name": "下圆锥基座 (Lower Base)", "material": "40 段平滑圆锥基体", "desc": "展示底圆半径、高线及母线倾斜几何特征。", "difficulty": "需区分底圆透视椭圆与真实斜截椭圆。", "examPoint": "考点 03：用 Dandelin 双球定理打通几何截面与焦点距离定义。" },
        { "id": "P-04", "name": "激光斜切平面 (Laser Plane)", "material": "信号橙半透明光学面", "desc": "横贯圆锥的切割基准面，清晰界定交线生成条件。", "difficulty": "区分无限延展的数学平面与有界截面边界。", "examPoint": "考点 04：平面方程与二次曲面方程联立求解思路。" },
        { "id": "P-05", "name": "截交椭圆轨迹 (Conic Ring)", "material": "高光环面轨迹", "desc": "圆锥表面与斜切平面的精确交集曲线，高亮展示长短轴特征。", "difficulty": "离心率仅由切割倾角决定，与截断高度无关。", "examPoint": "考点 05：离心率 e = cos(θ)/cos(β) 的几何直观推导。" },
        { "id": "P-06", "name": "中心光学轴芯 (Axis Rod)", "material": "对称回转中心轴", "desc": "标定圆锥旋转对称中心轴，用于量度切割夹角。", "difficulty": "还原“动线成面、动面成体”的空间生成视角。", "examPoint": "考点 06：对称轴在正交投影中的定位方法。" }
      ]
    },
    {
      "id": "lab-04",
      "code": "LAB-04",
      "webglModelId": "lab-04",
      "name": "多层解剖腔室示教模型",
      "shortName": "腔室",
      "sector": "医疗示教",
      "status": "R&D PREVIEW",
      "statusType": "rnd",
      "schematic": "bio",
      "tags": ["医疗示教", "多层剥离", "患教沟通"],
      "summary": "基于旋转车削曲面的三层有机腔室剖面模型，支持 X-RAY 透视与组织层级剥离（严守非诊断工具边界）。",
      "specs": { "partsCount": "06 PARTS", "delivery": "H5 / IPAD", "loadTarget": "< 2.0 MB", "cycle": "3–5 周定制" },
      "enabled": true,
      "parts": [
        { "id": "P-01", "name": "外层纤维包膜 (Outer Capsule)", "material": "光滑结缔组织示意层", "desc": "包覆腔室外围的致密保护层，标定与相邻组织的物理边界。", "difficulty": "二维切片很难向患者讲清“包膜内范围”与“微创深度”，三维剥离一眼即懂。", "examPoint": "边界声明：仅作结构层次与术式沟通演示，不构成医疗诊断结论。" },
        { "id": "P-02", "name": "肌性壁组织层 (Muscular Wall)", "material": "信号橙功能标注层", "desc": "核心支撑/收缩层，独立拉出展示壁厚分布特征。", "difficulty": "透视模式（X-RAY）可在保留外轮廓前提下清晰呈现厚度变化。", "examPoint": "应用场景：支持绑定医生自定义标注，缩短术前知情沟通耗时。" },
        { "id": "P-03", "name": "内衬上皮层 (Endothelial Liner)", "material": "低摩擦内壁示意", "desc": "直接接触腔内介质的薄层内衬，呈现完整通道轮廓。", "difficulty": "教学中需强调各层天然间隙，辅助建立空间解剖层级感。", "examPoint": "应用场景：可接入 AI 语音问答，点击组织层触发解剖特征复述。" },
        { "id": "P-04", "name": "上瓣膜定位环 (Upper Valve)", "material": "高对比纤维环示意", "desc": "标定入口方向性边界与关键解剖锚定平面。", "difficulty": "三维旋转直观建立空间姿态与置入方位直觉。", "examPoint": "扩展性：可替换为口腔种植体导板、骨科关节等任意示教资产。" },
        { "id": "P-05", "name": "下瓣膜定位环 (Lower Valve)", "material": "高对比纤维环示意", "desc": "位于出口端支撑环，协同划分腔体三段功能区。", "difficulty": "轴向爆炸清晰拆解入口、主体腔室与出口分区。", "examPoint": "应用场景：适合药械企业向科室进行 3D 作用机理（MOA）演示。" },
        { "id": "P-06", "name": "中央分隔流道 (Core Septum)", "material": "光学青流道轴线", "desc": "示意内部主分隔与中心介质流动路径。", "difficulty": "将抽象流体路径具象化，大幅降低患者与家属理解焦虑。", "examPoint": "交付方式：轻量化网页包，微信/iPad 扫码即看。" }
      ]
    }
  ],
  "workflow": [
    { "step": "01", "kpi": "INPUT", "title": "需求与资产接入", "body": "导入教案脚本、工业 CAD、Blender 模型或医学参考资料，梳理核心拆解层级与交互考核节点。" },
    { "step": "02", "kpi": "≤ 2MB", "title": "3D 轻量化管线", "body": "执行拓扑减面、部件树规范命名与 Draco 压缩，将单场景压至秒级加载并保留工程级高光轮廓。" },
    { "step": "03", "kpi": "60 FPS", "title": "Shader 与 AI 封装", "body": "编写 WebGL 着色器、拆解/剖切/透视与参数联动逻辑，按需嵌入 AI 部件问答与轨迹评价。" },
    { "step": "04", "kpi": "2–4 WKS", "title": "跨端部署与交付", "body": "交付独立源码、静态部署包或云端托管方案，完成桌面/平板/大屏实测与持续迭代支持。" }
  ],
  "contact": {
    "channels": [
      {
        "tag": "CHANNEL A",
        "badge": "标准产品",
        "title": "采购 / 试用在线 3D 课件",
        "desc": "面向个人教师、教培与院校团队，通过 XiangLook 获取现成标准化 3D 互动课件与在线试用通道。",
        "actionType": "xianglook",
        "actionLabel": "进入 XiangLook ↗"
      },
      {
        "tag": "CHANNEL B",
        "badge": "定制项目",
        "title": "B 端 3D 交互定制 / 技术合作",
        "desc": "承接高校/职教虚拟仿真、医疗示教与患教可视化、工业装备 3D 选型与多语言数字说明书。",
        "actionType": "email",
        "actionLabel": "contact@xianggou.studio"
      }
    ],
    "briefTemplates": [
      {
        "key": "edu",
        "label": "高校/职教虚拟仿真",
        "template": "项目类型：高校 / 职教 AI+3D 实训课件定制\n目标场景：专业课演示 / 实操实训 / 虚拟仿真项目申报\n预期资产：现有教案/模型 或 需从零构建\n联系方式：（请填写微信 / 电话）"
      },
      {
        "key": "med",
        "label": "医疗教学/患教 3D",
        "template": "项目类型：医疗教学 / 消费医疗 3D 医患沟通可视化\n目标场景：解剖示教 / 术前方案演示 / 药械产品 3D 手册\n合规说明：仅作可视化沟通与教学，非诊断工具\n联系方式：（请填写微信 / 电话）"
      },
      {
        "key": "ind",
        "label": "工业装备/数字说明书",
        "template": "项目类型：工业装备 3D 选型与多语言数字说明书\n目标场景：售前方案展示 / 海外展会演示 / 售后拆装指引\n预期资产：现有 CAD 图纸 / PDF 技术手册\n联系方式：（请填写微信 / 电话）"
      },
      {
        "key": "xl",
        "label": "XiangLook 机构试用",
        "template": "项目类型：XiangLook 标准 3D 课件机构试用 / 采购\n目标学科：请输入关注的课程或方向\n预计使用规模：个人教师 / 院系团队 / 机构采购\n联系方式：（请填写微信 / 电话）"
      }
    ]
  }
};
