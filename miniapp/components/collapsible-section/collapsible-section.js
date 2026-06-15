/**
 * collapsible-section — 可折叠面板
 *
 * 从 web/src/components/CollapsibleSection/CollapsibleSection.tsx 移植。
 *
 * Properties:
 *   title          - 面板标题
 *   defaultExpanded - 默认展开
 *   compactPreview - 折叠时的预览文本
 *
 * Slots:
 *   default        - 面板内容
 */

Component({
  properties: {
    title: { type: String, value: '' },
    defaultExpanded: { type: Boolean, value: false },
    compactPreview: { type: String, value: '' },
  },

  data: {
    expanded: false,
  },

  lifetimes: {
    attached: function () {
      this.setData({ expanded: this.properties.defaultExpanded });
    },
  },

  methods: {
    onToggle: function () {
      this.setData({ expanded: !this.data.expanded });
    },
  },
});
