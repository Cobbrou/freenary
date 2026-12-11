import { useDataExport } from "../model/use-data-export";
import { DataExportPaneView } from "./data-export-pane-view";

export const DataExportPane = () => {
  const { download, isDownloading } = useDataExport();

  return (
    <DataExportPaneView isDownloading={isDownloading} onDownload={download} />
  );
};
