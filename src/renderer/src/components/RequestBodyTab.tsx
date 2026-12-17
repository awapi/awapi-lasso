import React, { useState } from 'react';
import Editor from '@monaco-editor/react';
import { Sparkles, Trash2 } from 'lucide-react';
import YAML from 'yaml';
import type {
  FormDataEntry,
  RequestBodyConfig,
  RequestBodyMode,
} from '../../../shared/collectionSchema';
import { KeyValueTable } from './KeyValueTable';
import { useTheme } from '../context/ThemeContext';

export interface RequestBodyTabProps {
  body: RequestBodyConfig;
  onChange: (body: RequestBodyConfig) => void;
}

const BODY_MODES: Array<{ value: RequestBodyMode; label: string }> = [
  { value: 'none', label: 'None' },
  { value: 'json', label: 'JSON' },
  { value: 'yaml', label: 'YAML' },
  { value: 'xml', label: 'XML' },
  { value: 'text', label: 'Raw Text' },
  { value: 'form-urlencoded', label: 'Form URL-Encoded' },
  { value: 'multipart-form', label: 'Multipart Form' },
  { value: 'binary', label: 'Binary File' },
];

export function prettifyBodyContent(mode: RequestBodyMode, rawContent: string): string {
  if (!rawContent || !rawContent.trim()) return rawContent;
  try {
    if (mode === 'json') {
      return JSON.stringify(JSON.parse(rawContent), null, 2);
    }
    if (mode === 'yaml') {
      const parsed = YAML.parse(rawContent);
      return YAML.stringify(parsed, { indent: 2 }).trimEnd();
    }
  } catch {
    // keep original on syntax error
  }
  return rawContent;
}

export const RequestBodyTab: React.FC<RequestBodyTabProps> = ({ body, onChange }) => {
  const { colors, isLight } = useTheme();
  const [prettifyError, setPrettifyError] = useState<string | null>(null);

  const isStructuredText =
    body.mode === 'json' ||
    body.mode === 'yaml' ||
    body.mode === 'xml' ||
    body.mode === 'html' ||
    body.mode === 'text';

  const handleModeChange = (mode: RequestBodyMode) => {
    setPrettifyError(null);
    onChange({
      ...body,
      mode,
      urlEncoded: body.urlEncoded ?? [],
      formData: body.formData ?? [],
    });
  };

  const handlePrettify = () => {
    setPrettifyError(null);
    const current = body.content ?? '';
    if (!current.trim()) return;
    try {
      if (body.mode === 'json') {
        const formatted = JSON.stringify(JSON.parse(current), null, 2);
        onChange({ ...body, content: formatted });
      } else if (body.mode === 'yaml') {
        const formatted = YAML.stringify(YAML.parse(current), { indent: 2 }).trimEnd();
        onChange({ ...body, content: formatted });
      }
    } catch (err) {
      setPrettifyError(err instanceof Error ? err.message : 'Unable to format payload');
    }
  };

  const isMultipartRowEmpty = (entry: FormDataEntry): boolean =>
    !entry.key && !entry.value && !entry.filePath && entry.type === 'text';

  const handleMultipartChange = (index: number, patch: Partial<FormDataEntry>) => {
    const current = body.formData ?? [];
    if (index >= current.length) {
      const nextEntry: FormDataEntry = {
        key: '',
        type: 'text',
        value: '',
        enabled: true,
        ...patch,
      };
      onChange({ ...body, formData: [...current, nextEntry] });
      return;
    }
    const next = current.map((entry, idx) => (idx === index ? { ...entry, ...patch } : entry));
    onChange({ ...body, formData: next });
  };

  const handleDeleteMultipartRow = (index: number) => {
    const current = body.formData ?? [];
    onChange({
      ...body,
      formData: current.filter((_, idx) => idx !== index),
    });
  };

  const multipartEntries = body.formData ?? [];
  const lastMultipartEntry = multipartEntries[multipartEntries.length - 1];
  const showMultipartPlaceholder = !lastMultipartEntry || !isMultipartRowEmpty(lastMultipartEntry);
  const displayMultipartRows: Array<{ entry: FormDataEntry; isPlaceholder: boolean }> = [
    ...multipartEntries.map(entry => ({ entry, isPlaceholder: false })),
    ...(showMultipartPlaceholder
      ? [{ entry: { key: '', type: 'text' as const, value: '', enabled: true }, isPlaceholder: true }]
      : []),
  ];

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '6px 10px',
    borderRadius: 6,
    border: `1px solid ${colors.border}`,
    backgroundColor: colors.bgPrimary,
    color: colors.textPrimary,
    fontSize: 12,
    fontFamily: 'monospace',
    outline: 'none',
  };

  const cellInputStyle: React.CSSProperties = {
    width: '100%',
    height: 30,
    padding: '0 10px',
    border: 'none',
    borderRadius: 0,
    outline: 'none',
    backgroundColor: 'transparent',
    color: colors.textPrimary,
    fontSize: 12,
    fontFamily: 'monospace',
  };

  const thStyle: React.CSSProperties = {
    padding: '6px 10px',
    fontSize: 11,
    fontWeight: 600,
    color: colors.textMuted,
    borderRight: `1px solid ${colors.borderSubtle}`,
    textAlign: 'left',
  };

  const tdCellStyle: React.CSSProperties = {
    padding: 0,
    borderRight: `1px solid ${colors.borderSubtle}`,
  };

  const isTestEnv = typeof process !== 'undefined' && Boolean(process.env.VITEST);

  return (
    <div
      data-testid="request-body-tab"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        flex: 1,
        minHeight: 0,
        height: '100%',
      }}
    >
      {/* Mode Selector Bar & Prettify Button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 6,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
          {BODY_MODES.map(m => {
            const active = body.mode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                className={active ? undefined : 'aw-ghost-btn'}
                data-testid={`body-mode-${m.value}`}
                onClick={() => handleModeChange(m.value)}
                style={{
                  padding: '4px 9px',
                  borderRadius: 4,
                  border: 'none',
                  backgroundColor: active ? `${colors.accent}20` : 'transparent',
                  color: active ? colors.accent : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {(body.mode === 'json' || body.mode === 'yaml') && (
          <button
            type="button"
            className="aw-ghost-btn"
            data-testid="body-prettify-btn"
            onClick={handlePrettify}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 8px',
              borderRadius: 4,
              border: 'none',
              backgroundColor: 'transparent',
              color: colors.textSecondary,
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            <Sparkles size={12} />
            Prettify
          </button>
        )}
      </div>

      {prettifyError && (
        <div
          data-testid="body-prettify-error"
          style={{ fontSize: 11, color: colors.danger }}
        >
          {prettifyError}
        </div>
      )}

      {body.mode === 'none' && (
        <div
          data-testid="body-none-msg"
          style={{
            fontSize: 12,
            color: colors.textMuted,
            padding: '12px 2px',
          }}
        >
          This request does not have a body payload.
        </div>
      )}

      {isStructuredText && (
        <div
          data-testid="body-editor-container"
          style={{
            flex: 1,
            minHeight: 160,
            display: 'flex',
            flexDirection: 'column',
            border: `1px solid ${colors.border}`,
            borderRadius: 6,
            overflow: 'hidden',
          }}
        >
          {isTestEnv ? (
            <textarea
              aria-label="Request Body Content"
              data-testid="body-content-textarea"
              value={body.content ?? ''}
              onChange={e => onChange({ ...body, content: e.target.value })}
              rows={10}
              style={{
                flex: 1,
                width: '100%',
                height: '100%',
                padding: 10,
                border: 'none',
                backgroundColor: colors.bgPrimary,
                color: colors.textPrimary,
                fontFamily: 'monospace',
                fontSize: 12,
                resize: 'none',
              }}
            />
          ) : (
            <div style={{ flex: 1, minHeight: 0 }}>
              <Editor
                height="100%"
                language={body.mode === 'text' ? 'plaintext' : body.mode}
                theme={isLight ? 'light' : 'vs-dark'}
                value={body.content ?? ''}
                onChange={val => onChange({ ...body, content: val ?? '' })}
                options={{
                  minimap: { enabled: false },
                  stickyScroll: { enabled: false },
                  fontSize: 12,
                  scrollBeyondLastLine: false,
                  automaticLayout: true,
                }}
              />
            </div>
          )}
        </div>
      )}

      {body.mode === 'form-urlencoded' && (
        <KeyValueTable
          entries={body.urlEncoded ?? []}
          onChange={urlEncoded => onChange({ ...body, urlEncoded })}
          keyPlaceholder="Field Name"
          valuePlaceholder="Field Value"
          testIdPrefix="body-urlencoded"
        />
      )}

      {body.mode === 'multipart-form' && (
        <div
          data-testid="body-multipart-section"
          style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
        >
          <div
            style={{
              border: `1px solid ${colors.border}`,
              borderRadius: 6,
              overflow: 'hidden',
              backgroundColor: colors.bgPrimary,
            }}
          >
            <table
              className="aw-grid-table"
              style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: colors.bgSecondary,
                    borderBottom: `1px solid ${colors.border}`,
                  }}
                >
                  <th style={{ ...thStyle, width: 34, padding: '6px 0' }} />
                  <th style={{ ...thStyle, width: '25%' }}>Field Key</th>
                  <th style={{ ...thStyle, width: 95 }}>Type</th>
                  <th style={thStyle}>Value / Local File Path</th>
                  <th style={{ ...thStyle, width: 44, borderRight: 'none' }} />
                </tr>
              </thead>
              <tbody>
                {displayMultipartRows.map(({ entry: row, isPlaceholder }, idx) => (
                  <tr
                    key={idx}
                    className="aw-grid-row"
                    data-testid={`multipart-row-${idx}`}
                    style={{
                      borderBottom:
                        idx < displayMultipartRows.length - 1
                          ? `1px solid ${colors.borderSubtle}`
                          : 'none',
                    }}
                  >
                    <td style={{ ...tdCellStyle, textAlign: 'center', width: 34 }}>
                      {!isPlaceholder && (
                        <input
                          type="checkbox"
                          checked={row.enabled !== false}
                          onChange={e => handleMultipartChange(idx, { enabled: e.target.checked })}
                          style={{ cursor: 'pointer', margin: 0, verticalAlign: 'middle' }}
                        />
                      )}
                    </td>
                    <td className="aw-grid-cell" style={tdCellStyle}>
                      <input
                        type="text"
                        className="aw-grid-input"
                        data-testid={`multipart-key-${idx}`}
                        value={row.key}
                        placeholder="Field key"
                        onChange={e => handleMultipartChange(idx, { key: e.target.value })}
                        style={cellInputStyle}
                      />
                    </td>
                    <td className="aw-grid-cell" style={tdCellStyle}>
                      <select
                        className="aw-grid-select"
                        data-testid={`multipart-type-${idx}`}
                        value={row.type}
                        onChange={e =>
                          handleMultipartChange(idx, {
                            type: e.target.value as 'text' | 'file',
                          })
                        }
                        style={cellInputStyle}
                      >
                        <option value="text">Text</option>
                        <option value="file">File</option>
                      </select>
                    </td>
                    <td className="aw-grid-cell" style={tdCellStyle}>
                      {row.type === 'file' ? (
                        <input
                          type="text"
                          className="aw-grid-input"
                          data-testid={`multipart-file-${idx}`}
                          value={row.filePath ?? ''}
                          placeholder="/path/to/upload.png"
                          onChange={e => handleMultipartChange(idx, { filePath: e.target.value })}
                          style={cellInputStyle}
                        />
                      ) : (
                        <input
                          type="text"
                          className="aw-grid-input"
                          data-testid={`multipart-value-${idx}`}
                          value={row.value ?? ''}
                          placeholder="Text value"
                          onChange={e => handleMultipartChange(idx, { value: e.target.value })}
                          style={cellInputStyle}
                        />
                      )}
                    </td>
                    <td style={{ padding: '0 6px', textAlign: 'right' }}>
                      {!isPlaceholder && (
                        <button
                          type="button"
                          className="aw-ghost-btn"
                          data-testid={`multipart-delete-${idx}`}
                          onClick={() => handleDeleteMultipartRow(idx)}
                          style={{
                            border: 'none',
                            borderRadius: 4,
                            background: 'transparent',
                            color: colors.danger,
                            cursor: 'pointer',
                            padding: 4,
                            display: 'inline-flex',
                            alignItems: 'center',
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {body.mode === 'binary' && (
        <div
          data-testid="body-binary-section"
          style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 480 }}
        >
          <label style={{ fontSize: 11, fontWeight: 600, color: colors.textSecondary }}>
            Local Binary File Path
          </label>
          <input
            type="text"
            data-testid="body-binary-path-input"
            value={body.binaryFilePath ?? ''}
            placeholder="/path/to/payload.bin"
            onChange={e => onChange({ ...body, binaryFilePath: e.target.value })}
            style={inputStyle}
          />
        </div>
      )}
    </div>
  );
};
