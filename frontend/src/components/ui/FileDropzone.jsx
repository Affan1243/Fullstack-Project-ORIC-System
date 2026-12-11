import { useId, useRef, useState } from 'react';
import { File, Upload, X } from 'lucide-react';
import { Button } from './Button';
import { ErrorNotice } from './ErrorNotice';
import styles from './FileDropzone.module.css';

export function FileDropzone({ files, onChange, accept = '', maxBytes, multiple = false, helper }) {
  const input = useRef(null);
  const helperId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');

  function select(selection) {
    const picked = [...selection];
    if (!picked.length) return;
    const allowed = accept.toLowerCase().split(',').map((rule) => rule.trim()).filter(Boolean);
    const invalid = picked.find((file) => allowed.length && !allowed.some((rule) => {
      if (rule.startsWith('.')) return file.name.toLowerCase().endsWith(rule);
      if (rule.endsWith('/*')) return file.type.startsWith(rule.slice(0, -1));
      return file.type === rule;
    }));
    const tooLarge = maxBytes && picked.find((file) => file.size > maxBytes);
    const message = invalid ? `“${invalid.name}” has an unsupported file type.`
      : tooLarge ? `“${tooLarge.name}” exceeds the file size limit.`
      : !multiple && picked.length > 1 ? 'Select a single file.' : '';
    setError(message);
    if (!message) onChange(multiple ? [...files, ...picked] : picked);
  }

  return (
    <div className={styles.group}>
      <div className={`${styles.zone} ${dragging ? styles.dragging : ''}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
        onDragLeave={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false); }}
        onDrop={(event) => { event.preventDefault(); setDragging(false); select(event.dataTransfer.files); }}
      >
        <input ref={input} type="file" hidden accept={accept} multiple={multiple}
          onChange={(event) => { select(event.target.files); event.target.value = ''; }} />
        <Upload size={22} aria-hidden="true" />
        <Button variant="secondary" size="sm" aria-describedby={helper ? helperId : undefined} onClick={() => input.current.click()}>Choose files</Button>
        <p id={helperId}>{helper || 'Drag files here to select them.'}</p>
      </div>
      {error && <ErrorNotice>{error}</ErrorNotice>}
      {!!files.length && (
        <ul className={styles.files}>
          {files.map((file, index) => (
            <li key={`${file.name}-${file.lastModified}-${index}`}>
              <File size={16} aria-hidden="true" /><span>{file.name}</span>
              <Button variant="ghost" size="sm" iconOnly aria-label={`Remove ${file.name}`}
                onClick={() => { setError(''); onChange(files.filter((_, fileIndex) => index !== fileIndex)); }}><X size={16} /></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
