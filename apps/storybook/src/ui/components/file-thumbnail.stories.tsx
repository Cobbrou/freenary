import { FileThumbnail } from "@freenary/ui/components/file-thumbnail";

import preview from "#.storybook/preview";

const receipt = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="128"><rect width="96" height="128" fill="#f4f4f5"/><rect x="12" y="16" width="72" height="8" fill="#a1a1aa"/><rect x="12" y="36" width="48" height="6" fill="#d4d4d8"/><rect x="12" y="50" width="56" height="6" fill="#d4d4d8"/><rect x="12" y="104" width="72" height="8" fill="#71717a"/></svg>'
)}`;

const meta = preview.meta({
  args: {
    file: { filename: "receipt.svg", mediaType: "image/svg+xml", url: receipt },
    size: 64,
  },
  component: FileThumbnail,
  title: "Atoms/File thumbnail",
});

export const Image = meta.story({});

export const Rounded = meta.story({ args: { radius: 16, size: 96 } });

export const Document = meta.story({
  args: {
    file: new File(["Date,Label,Amount"], "transactions.csv", {
      type: "text/csv",
    }),
  },
});
