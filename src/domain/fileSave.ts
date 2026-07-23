interface SaveFilePickerOptions {
  suggestedName?: string;
  types?: Array<{
    description: string;
    accept: Record<string, string[]>;
  }>;
}

interface FileSystemWritableFileStream {
  write(data: Blob): Promise<void>;
  close(): Promise<void>;
}

interface FileSystemFileHandle {
  createWritable(): Promise<FileSystemWritableFileStream>;
}

interface WindowWithSavePicker extends Window {
  showSaveFilePicker?: (options: SaveFilePickerOptions) => Promise<FileSystemFileHandle>;
}

export type CsvFileTarget = {
  handle: FileSystemFileHandle;
};

export type CsvSaveResult = {
  mode: 'picker' | 'download';
  target: CsvFileTarget | null;
};

export const saveCsvFile = async (
  filename: string,
  csv: string,
  target: CsvFileTarget | null = null,
): Promise<CsvSaveResult> => {
  const blob = new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' });
  let handle = target?.handle ?? null;
  const picker = (window as WindowWithSavePicker).showSaveFilePicker;

  if (handle || picker) {
    handle ??= await picker!({
      suggestedName: filename,
      types: [
        {
          description: 'CSV-Datei',
          accept: { 'text/csv': ['.csv'] },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
    return { mode: 'picker', target: { handle } };
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return { mode: 'download', target: null };
};
