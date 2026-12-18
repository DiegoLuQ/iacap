import { mergeAttributes, Node } from "@tiptap/core";

export const CalloutExtension = Node.create({
  name: "aicapCallout",
  group: "block",
  content: "block+",
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="aicap-callout"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "aicap-callout",
        class: "aicap-callout",
      }),
      0,
    ];
  },
});
