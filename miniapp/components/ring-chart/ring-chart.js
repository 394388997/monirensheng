/**
 * ring-chart — 环形属性图
 *
 * 从 web/src/components/RingChart/RingChart.tsx 移植（Canvas 2D 替代 SVG）。
 *
 * Properties:
 *   sVector   - 属性向量 {W, S_val, T, E, I}
 *   age       - 年龄
 *   compact   - 紧凑模式（只显示5个彩色圆点）
 */

var DIM_KEYS = ['W', 'S_val', 'T', 'E', 'I'];
var DIM_COLORS = { W: '#ffd54f', S_val: '#4fc3f7', T: '#ba68c8', E: '#ef5350', I: '#66bb6a' };
var DIM_ICONS = { W: '💰', S_val: '🌐', T: '⏰', E: '💕', I: '🧠' };

Component({
  properties: {
    sVector: { type: Object, value: {} },
    age: { type: Number, value: 18 },
    compact: { type: Boolean, value: false },
  },

  lifetimes: {
    attached: function () {
      if (!this.properties.compact) this._draw();
    },
  },

  observers: {
    'sVector': function () {
      if (!this.properties.compact) this._draw();
    },
  },

  data: {
    rings: [],
  },

  methods: {
    _draw: function () {
      var that = this;
      var sv = this.properties.sVector || {};
      var age = this.properties.age || 18;

      // Precompute ring display data
      var rings = DIM_KEYS.map(function (k) {
        var v = sv[k] || 50;
        return { key: k, icon: DIM_ICONS[k], color: DIM_COLORS[k], value: v, valueText: v.toFixed(0) };
      });
      this.setData({ rings: rings, ageText: age.toFixed(1) });

      // Canvas 2D drawing
      var query = wx.createSelectorQuery().in(this);
      query.select('#ringCanvas')
        .fields({ node: true, size: true })
        .exec(function (res) {
          if (!res || !res[0] || !res[0].node) return;
          var canvas = res[0].node;
          var ctx = canvas.getContext('2d');
          var dpr = wx.getSystemInfoSync().pixelRatio;
          var size = 160;
          canvas.width = size * dpr;
          canvas.height = size * dpr;
          ctx.scale(dpr, dpr);

          var cx = 80, cy = 80, maxR = 60, ringW = 8;
          var n = DIM_KEYS.length;

          ctx.clearRect(0, 0, 160, 160);

          // Background rings
          for (var i = 0; i < n; i++) {
            var r = maxR - (i % n) * (ringW + 2);
            var startAngle = -Math.PI / 2;
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.strokeStyle = '#2a2a4a';
            ctx.lineWidth = ringW;
            ctx.stroke();
          }

          // Data arcs
          for (var j = 0; j < n; j++) {
            var k = DIM_KEYS[j];
            var v = Math.min(100, Math.max(0, sv[k] || 50));
            var pct = v / 100;
            var r = maxR - j * (ringW + 2);
            var startAngle = -Math.PI / 2;
            var endAngle = startAngle + Math.PI * 2 * pct;
            ctx.beginPath();
            ctx.arc(cx, cy, r, startAngle, endAngle);
            ctx.strokeStyle = DIM_COLORS[k];
            ctx.lineWidth = ringW;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          // Center text
          ctx.fillStyle = '#ffffff';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(age.toFixed(1), cx, cy - 4);
          ctx.font = '9px sans-serif';
          ctx.fillStyle = '#808090';
          ctx.fillText('岁', cx, cy + 10);
        });
    },
  },
});
