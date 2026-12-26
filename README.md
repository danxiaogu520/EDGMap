# 归墟之门 · 世界图志

《欧陆风云 IV》模组《归墟之门》的 1444 年开局地图。点击国家可查看政体、统治者、外交和背景。左上角可以切换语言、只显示推荐国或隐藏国家名字。点击选项或左右拖动色块即可切换。

[打开地图](https://danxiaogu520.github.io/EDGMap/)

点击地图左上角的「查看推荐国列表」，将鼠标悬停在盾徽上阅读介绍。单击盾徽会打开国家档案，地图中央的金色圆点标出首都。也可以用 Tab 浏览盾徽，按 Enter 选国，按 Esc 关闭。手机上直接点按盾徽即可在档案中阅读。

## 本地预览

在仓库根目录运行：

```sh
python -m http.server 8765 --bind 127.0.0.1 --directory dist
```

浏览器打开 [本地地图](http://127.0.0.1:8765/)。`dist/` 包含可直接部署的网页、地图数据、字体和图片，浏览及部署均不需要安装游戏。GitHub Pages 通过 [GitHub Actions](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) 发布 `dist/`，向 `main` 推送更新会重新部署。

`scripts/` 是在本地更新数据时使用的 Python 工具。地图导入需要已安装的游戏和脚本指定的 Steam 创意工坊模组；设定导入需要本地的 Word 原文件。部署使用仓库内已有的导出文件。

## 自动截图

推送到 `main` 会触发 `Capture recommended maps`。工作流只显示推荐国，隐藏国家名字和界面，在仓库根目录更新 `recommended.png`。主图覆盖不到全部推荐国时，另存 `recommended-east.png`。两张图都无法完整容纳的国家会在任务日志中列出，检查失败时保留原图。只有图片变化时才会自动提交。

EDGMap 和 DDMap 都使用 3360 × 2640 像素、2 倍缩放。以地图左上角为原点，主图中心为 (3376, 660)，东亚图中心为 (4680, 960)。两套机位固定，不随推荐国变化而移动。

在仓库根目录运行以下命令可复现截图。已安装 Chrome 时，也可以跳过第二步，运行 `python scripts/capture_maps.py --channel chrome`。

```sh
python -m pip install playwright==1.56.0
python -m playwright install --only-shell chromium
python scripts/capture_maps.py
```

## 更新推荐国

在地图数据更新后，使用与 `build_demo.py` 相同的 Python 环境运行以下命令。

```sh
python scripts/import_recommendations.py
```

默认读取当前用户文档目录下的 `Paradox Interactive/Europa Universalis IV/mod/EDG` 和本机 Steam 安装目录。可用 `--edg` 和 `--steamapps` 指定路径。脚本从 EDG 的 `source/recommended_nations.json` 导入文案，核对九行图板的盾徽位置和各国首都，更新 `dist/data/recommendations/`、马穆鲁克盾徽和面板字体。字体使用 Steam 创意工坊汉化模组 `2976470733`。

英文推荐国文案单独保存在 `dist/data/recommendations/en.json`。更新译稿时，用英文版 `recommended_nations.json` 替换此文件，保留原有国家代码、组合成员和特殊提示中的旗帜标记。网页按国家代码匹配两版文案，中文导入脚本不会覆盖英文文件。英文列表从原图提取盾徽，单独显示英文国名。推荐国档案优先显示对应语言的推荐国故事，详细背景保留中文设定原文。

那不勒斯诸国和麦西亚自治城市各有三个可独立点选的盾徽。组内共用介绍，点击时定位各自的首都。麦西亚三个自治城市的历史文件均将首都写为伦敦。导入时，若国家开局只有一个省份且设定首都在境外，使用该省份的城市坐标和名称。

马穆鲁克没有开局领土，点击其盾徽会定位萨哈达首都，并跳到萨哈达下方的马穆鲁克档案。两份档案可通过按钮互相跳转，只有萨哈达显示开局数据。

游戏界面素材和字体源自《欧陆风云 IV》及相关模组，设定文本源自《归墟之门设定》1.300。本站为非官方地图项目。
