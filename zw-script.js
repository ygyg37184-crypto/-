/* =========================================================
   ① 全唐词云（总词云）
========================================================= */
function initWordcloudAll() {
  const chartAll = echarts.init(document.getElementById("wordcloud-all"));

  fetch("WO/wordcloud_all.json")
    .then(r => r.json())
    .then(raw => {
      const topN = raw.slice(0, 200);
      const total = topN.reduce((s, x) => s + x.count, 0);

      const data = topN.map(item => ({
        name: item.word,
        value: item.score * 1.4,
        count: item.count,
        percent: (item.count / total * 100)
      }));

      const ellipsePath =
        "path://M 0 100 A 100 60 0 1 1 0 -100 A 100 60 0 1 1 0 100 Z";

      const option = {
        backgroundColor: "#f5f0e6",
        animationDuration: 2000,
        animationEasing: "cubicOut",

        tooltip: {
          show: true,
          trigger: "item",
          backgroundColor: "rgba(255,255,255,0.95)",
          borderColor: "#c8b28a",
          borderWidth: 1,
          padding: 10,
          textStyle: { color: "#5b4632" },

          // ⭐ tooltip 内容（含小饼图容器）
          formatter: function (p) {
            if (!p.data) return "";

            const name = p.name;
            const count = p.data.count;
            const percent = p.data.percent.toFixed(2);
            const chartId = "miniPie_" + name;

            return `
              <div style="font-size:16px;margin-bottom:6px;">「${name}」</div>
              <div id="${chartId}" style="width:120px;height:120px;margin:auto;"></div>
              <div style="margin-top:6px;">出现次数：<b>${count}</b></div>
              <div>占全唐比例：<b>${percent}%</b></div>
            `;
          },

          // ⭐ wordCloud 不触发 showTip，只能用 position 回调
          position: function (pos, params, dom) {
            renderMiniPie(params);
            return pos;
          }
        },

        series: [{
          type: "wordCloud",
          shape: ellipsePath,
          gridSize: 6,
          sizeRange: [12, 80],
          rotationRange: [-30, 30],
          width: "100%",
          height: "100%",
          drawOutOfBound: false,
          textStyle: {
            fontFamily: "STKaiti, KaiTi, serif",
            color: () => {
              const colors = ["#35524a", "#8c3f3f", "#2f4858", "#a66a3f", "#6b4c3b"];
              return colors[Math.floor(Math.random() * colors.length)];
            }
          },
          emphasis: {
            textStyle: {
              shadowBlur: 10,
              shadowColor: "rgba(0,0,0,0.3)",
              color: "#b22222"
            }
          },
          data: data
        }]
      };

      chartAll.setOption(option);
      window.addEventListener("resize", () => chartAll.resize());

      /* =========================================================
         ⭐ 小饼图渲染函数（核心）
      ========================================================= */
      function renderMiniPie(params) {
        if (!params.data) return;

        const name = params.name;
        const percent = params.data.percent;
        const chartId = "miniPie_" + name;

        // ⭐ 等 tooltip DOM 插入后再执行
        setTimeout(() => {
          const dom = document.getElementById(chartId);
          if (!dom) return;

          const mini = echarts.init(dom);

          mini.setOption({
            series: [{
              type: "pie",
              radius: ["40%", "70%"],
              label: { show: false },
              data: [
                { value: percent, name: "占比", itemStyle: { color: "#d95f5f" } },
                { value: 100 - percent, name: "其他", itemStyle: { color: "#ddd" } }
              ]
            }]
          });
        }, 0);
      }
    });
}


/* =========================================================
   ② 年代模块
========================================================= */
function initEraModule() {
  const wcChart = echarts.init(document.getElementById("era-wordcloud"));
  const emoChart = echarts.init(document.getElementById("era-emotion"));
  const emotionColors = {
    "豪壮": "#d95f5f",  // 红
    "忧愤": "#e08e3c",  // 橙
    "闲逸": "#e3c567",  // 黄
    "哀婉": "#7fb685",  // 绿
    "苍茫": "#5b8db8",  // 蓝
    "孤寂": "#8e6bbf"   // 紫
  };

  function loadPoetList(era) {
    fetch("PB/PBE.json")
      .then(r => r.json())
      .then(data => {
        let list = data[era] || [];
        list.sort((a, b) => b.count - a.count);

        const box = document.getElementById("era-poet-list");
        box.innerHTML = "";

        list.forEach(p => {
          const poetName = p.name;

          fetch(`PM/${poetName}.json`)
            .then(r => r.json())
            .then(info => {
              const div = document.createElement("div");
              div.className = "era-poet-item";

              const birth = info.birth_death || "不详";
              const school = info.school || "不详";
              const bio = info.bio ? info.bio.slice(0, 40) + "…" : "生平不详";

              div.innerHTML = `
                <div class="era-poet-name">${poetName}</div>
                <div class="era-poet-meta">生卒年：${birth}</div>
                <div class="era-poet-meta">流派：${school}</div>
                <div class="era-poet-bio">${bio}</div>
              `;

              div.onclick = () => openPoetModal(poetName);

              box.appendChild(div);
            });
        });
      });
  }

  function openPoetModal(name) {
    fetch(`PM/${name}.json`)
      .then(r => r.json())
      .then(info => {
        document.getElementById("era-modal-name").textContent = name;
        document.getElementById("era-modal-birth").textContent =
          "生卒年：" + (info.birth_death || "不详");
        document.getElementById("era-modal-school").textContent =
          "流派：" + (info.school || "不详");
        document.getElementById("era-modal-bio").textContent =
          info.bio || "生平不详";

        document.getElementById("era-poet-modal").classList.remove("era-hidden");
      });
  }

  document.getElementById("era-modal-close").onclick = () => {
    document.getElementById("era-poet-modal").classList.add("era-hidden");
  };

  document.getElementById("era-poet-modal").onclick = e => {
    if (e.target.id === "era-poet-modal") {
      document.getElementById("era-poet-modal").classList.add("era-hidden");
    }
  };

  function loadWordCloud(era) {
    const map = {
      "初唐": "WO/wordcloud_chutang.json",
      "盛唐": "WO/wordcloud_shengtang.json",
      "中唐": "WO/wordcloud_zhongtang.json",
      "晚唐": "WO/wordcloud_wantang.json"
    };

    fetch(map[era])
      .then(r => r.json())
      .then(raw => {
        const topN = raw.slice(0, 150);
        const total = topN.reduce((s, x) => s + x.count, 0);

        const data = topN.map(item => ({
          name: item.word,
          value: item.score * 1.4,
          count: item.count,
          percent: item.count / total * 100
        }));

        const ellipse =
          "path://M 0 100 A 100 60 0 1 1 0 -100 A 100 60 0 1 1 0 100 Z";

        wcChart.setOption({
          backgroundColor: "#faf5ec",
          animationDuration: 2000,
          series: [{
            type: "wordCloud",
            shape: ellipse,
            gridSize: 6,
            sizeRange: [12, 80],
            rotationRange: [-30, 30],
            textStyle: {
              fontFamily: "KaiTi",
              color: () =>
                ["#35524a", "#8c3f3f", "#2f4858", "#a66a3f", "#6b4c3b"][
                  Math.floor(Math.random() * 5)
                ]
            },
            data: data
          }],
          tooltip: {
            formatter: p => `
              <b>${p.name}</b><br>
              次数：${p.data.count}<br>
              占比：${p.data.percent.toFixed(2)}%
            `
          }
        });
      });
  }

  function loadEmotion(era) {
    const map = {
      "初唐": "ES/emotion_chutang.json",
      "盛唐": "ES/emotion_shengtang.json",
      "中唐": "ES/emotion_zhongtang.json",
      "晚唐": "ES/emotion_wantang.json"
    };

    fetch(map[era])
      .then(r => r.json())
      .then(raw => {
        emoChart.setOption({
          backgroundColor: "#faf5ec",
          tooltip: { trigger: "item" },
          series: [{
            type: "pie",
            roseType: "radius",
            radius: ["20%", "70%"],
            data: raw.map(x => ({
              name: x.emotion,
              value: x.count,
                itemStyle: {
                  color: emotionColors[x.emotion]   // ⭐ 使用词云图同款配色
                }
            }))
          }]
        });
      });
  }

  function switchEra(era) {
    document.querySelectorAll(".era-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.era === era);
    });

    loadPoetList(era);
    loadWordCloud(era);
    loadEmotion(era);

    document.getElementById("era-wc-label").textContent = era + "关键词";
    document.getElementById("era-emo-label").textContent = era + "情感图";
  }

  switchEra("初唐");

  document.querySelectorAll(".era-btn").forEach(btn => {
    btn.onclick = () => switchEra(btn.dataset.era);
  });
}

/* =========================================================
   ③ 流派模块
========================================================= */
function initSchoolModule() {
  const schoolIntro = {
    "豪放派": "豪放派风格雄浑奔放，气势宏大，意象壮阔，常表现豪情壮志。",
    "婉约派": "婉约派风格细腻柔美，多写离愁别绪、闺情相思。",
    "田园山水诗派": "田园山水派描写自然风光与隐逸生活，意境清幽。",
    "边塞诗派": "边塞诗派描写边疆风光、军旅生活，风格雄浑悲壮。",
    "新乐府派": "新乐府派多反映社会现实，语言质朴，情感深沉。",
    "花间词派": "花间词派风格绮丽婉转，多写男女情爱与闺阁生活。"
  };

  function loadRandomPoemSchool(school) {
    fetch("PB/PBS.json")
      .then(r => r.json())
      .then(data => {
        const poets = data[school];
        const poet = poets[Math.floor(Math.random() * poets.length)].name;

        fetch(`PM/${poet}.json`)
          .then(r => r.json())
          .then(info => {
            const poems = info.poems;
            const poem = poems[Math.floor(Math.random() * poems.length)];

            document.getElementById("school-poem-box").textContent =
              poem.title + "\n" +
              `【${info.poet}｜${info.era}】\n\n` +
              poem.paragraphs.join("\n");
          });
      });
  }

  const schoolChart = echarts.init(document.getElementById("school-chart-box"));

  function loadSchoolChart(currentSchool) {
    fetch("PB/PBEAS.json")
      .then(r => r.json())
      .then(raw => {
        const eras = ["初唐", "盛唐", "中唐", "晚唐"];
        const schools = [
          "豪放派", "婉约派", "田园山水诗派",
          "边塞诗派", "新乐府派", "花间词派"
        ];

        const data = {};
        eras.forEach(era => {
          data[era] = {};
          schools.forEach(school => {
            const arr = raw[era]?.[school] || [];
            data[era][school] = arr.length;
          });
        });

        const series = schools.map(school => ({
          name: school,
          type: "bar",
          data: eras.map(era => data[era][school]),
          itemStyle: {
            color: school === currentSchool ? "#e88a9a" : "#d8c7a3"
          },
          label: {
            show: true,
            position: "top",
            formatter: v => v.value
          }
        }));

        schoolChart.setOption({
          tooltip: { trigger: "axis" },
          legend: { data: schools },
          xAxis: { type: "category", data: eras },
          yAxis: { type: "value" },
          series: series
        });

        schoolChart.resize();
      });
  }

  function switchSchool(school) {
    document.querySelectorAll(".school-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.school === school);
    });

    document.getElementById("school-intro-title").textContent = school;
    document.getElementById("school-intro-text").textContent = schoolIntro[school];

    loadRandomPoemSchool(school);
    loadSchoolChart(school);
  }

  switchSchool("豪放派");

  document.querySelectorAll(".school-btn").forEach(btn => {
    btn.onclick = () => switchSchool(btn.dataset.school);
  });

  document.getElementById("school-random-btn").onclick = () => {
    const school = document.querySelector(".school-btn.active").dataset.school;
    loadRandomPoemSchool(school);
  };
}

/* =========================================================
   ④ 情感模块
========================================================= */
function initEmotionModule() {
  const emotionIntro = {
    "豪壮": "豪壮情感多表现慷慨激昂、壮志难酬、气势磅礴。",
    "忧愤": "忧愤情感多表现愤懑、悲愤、忧思交织的情绪。",
    "闲逸": "闲逸情感多表现恬淡、自然、隐逸生活。",
    "哀婉": "哀婉情感多表现柔情、悲伤、细腻的情绪。",
    "苍茫": "苍茫情感多表现天地辽阔、人生渺小的意境。",
    "孤寂": "孤寂情感多表现孤独、清冷、寂寞的心境。"
  };

  function loadRandomEmotionPoem(emotion) {
    const fileMap = {
      "豪壮": "emotion_output/emotion_豪壮.json",
      "忧愤": "emotion_output/emotion_忧愤.json",
      "闲逸": "emotion_output/emotion_闲逸.json",
      "哀婉": "emotion_output/emotion_哀婉.json",
      "苍茫": "emotion_output/emotion_苍茫.json",
      "孤寂": "emotion_output/emotion_孤寂.json"
    };

    fetch(fileMap[emotion])
      .then(r => r.json())
      .then(list => {
        if (!list || list.length === 0) {
          document.getElementById("emotion-poem-box").textContent =
            "该情感暂无诗歌";
          return;
        }

        const poem = list[Math.floor(Math.random() * list.length)];

        document.getElementById("emotion-poem-box").textContent =
          poem.title + "\n" +
          `【${poem.poet}｜${poem.era}】\n\n` +
          poem.paragraphs.join("\n");
      });
  }

  function loadRoseCharts(emotion) {
    const files = {
      "初唐": "ES/emotion_chutang.json",
      "盛唐": "ES/emotion_shengtang.json",
      "中唐": "ES/emotion_zhongtang.json",
      "晚唐": "ES/emotion_wantang.json"
    };

    Object.keys(files).forEach(era => {
      fetch(files[era])
        .then(r => r.json())
        .then(arr => {
          const chart = echarts.init(
            document.getElementById("emotion-rose-" + era)
          );

          const roseData = arr.map(item => ({
            name: item.emotion,
            value: item.count,
            itemStyle: {
              color: item.emotion === emotion ? "#e88a9a" : "#d8c7a3"
            }
          }));

          chart.setOption({
            title: { text: era, left: "center" },
            tooltip: {},
            series: [{
              type: "pie",
              roseType: "area",
              radius: ["20%", "70%"],
              data: roseData
            }]
          });
          chart.resize();
        });
    });
  }

  function switchEmotion(emotion) {
    document.querySelectorAll(".emotion-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.emotion === emotion);
    });

    document.getElementById("emotion-intro-title").textContent = emotion;
    document.getElementById("emotion-intro-text").textContent =
      emotionIntro[emotion];

    loadRandomEmotionPoem(emotion);
    loadRoseCharts(emotion);
  }

  switchEmotion("豪壮");

  document.querySelectorAll(".emotion-btn").forEach(btn => {
    btn.onclick = () => switchEmotion(btn.dataset.emotion);
  });

  document.getElementById("emotion-random-btn").onclick = () => {
    const emotion = document.querySelector(".emotion-btn.active").dataset.emotion;
    loadRandomEmotionPoem(emotion);
  };
}

// 顶栏按钮点击 → 平滑滚动
document.querySelectorAll(".topbar-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const targetId = btn.getAttribute("data-target");
    const target = document.getElementById(targetId);

    if (target) {
      const top = target.offsetTop - 80; // 预留顶栏高度
      window.scrollTo({
        top: top,
        behavior: "smooth"
      });
    }
  });
});

/* =========================================================
   初始化
========================================================= */
initWordcloudAll();
initEraModule();
initSchoolModule();
initEmotionModule();
