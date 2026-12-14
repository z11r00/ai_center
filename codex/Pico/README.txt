LITTLE ROBOT | Spine 3.7.94 动画资产（自动生成）
================================================
从头程序化生成的 2D 小机器人：散落部件 -> 自动切割 -> 自动装配骨架 -> 自动生成动作 -> 降级到 3.7.94。

文件
  Pico.json    骨架数据，spine=3.7.94，13 骨骼 / 12 插槽 / 1 皮肤(default)
               动画: idle(2s) / walk(1s) / run(0.8s) / jump(0.8s) / wave(2s) / attack(0.6s)
  Pico.atlas   图集描述，region 名 part-0..part-11
  Pico.png     图集贴图（直通 Alpha，非预乘）
  preview.html 自包含离线预览：内嵌骨架数据 + 部件图 base64，自制 Canvas 插值播放器

编辑器导入
  Spine 中选择 Import Data 导入 Pico.json，比例 1，图片路径 ./images/。
  皮肤 default 已设置好全部 12 个附件；骨骼命名 armL_*/armR_*/legL_*/legR_* 左右分明。
  注意: 骨骼坐标已转为相对父骨骼的标准 Spine 语义（非绝对画布坐标），可直接在编辑器中编辑。

运行时
  使用同目录 Pico.json / Pico.atlas / Pico.png，直通 Alpha、关闭预乘。
  循环动画: idle / walk / run / wave；建议单次: jump / attack。
  验证: 双击 preview.html 离线预览，6 个动作按钮可实时切换，已实测通过。

生成源工程（如需修改）
  roam/assets/robot/LittleRobot.spine  —— 3.8.75 中间工程（含全部 6 个动画）
  roam/assets/robot/gen_parts.py       —— 部件绘制
  roam/assets/robot/build_release.py   —— 3.8 -> 3.7.94 降级（skins 数组转 dict、path 转 region、坐标转相对、动画首帧规范化）
  roam/assets/robot/build_preview.py   —— 生成自包含 preview.html
