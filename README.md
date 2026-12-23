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

默认读取当前用户文档目录下的 `Paradox Interactive/Europa Universalis IV/mod/EDG` 和本机 Steam 安装目录。可用 `--edg` 和 `--steamapps` 指定路径。脚本读取 EDG 的推荐国配置、界面、中文本地化和首都省份的城市坐标，更新 `dist/data/recommendations/` 和面板字体。当前支持 EDG 的九行盾徽图板。未撰写介绍的国家保留原文「敬请期待」。

游戏界面素材和字体源自《欧陆风云 IV》及相关模组，设定文本源自《归墟之门设定》1.300。本站为非官方地图项目。
