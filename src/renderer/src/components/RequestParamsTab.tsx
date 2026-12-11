import React from 'react';
import type { PathParamEntry, QueryParamEntry } from '../../../shared/collectionSchema';
import { syncUrlFromQueryParams } from '../../../shared/urlParams';
import { KeyValueTable } from './KeyValueTable';
import { useTheme } from '../context/ThemeContext';

export interface RequestParamsTabProps {
  url: string;
  queryParams: QueryParamEntry[];
  pathParams: PathParamEntry[];
  onChange: (next: {
    url: string;
    queryParams: QueryParamEntry[];
    pathParams: PathParamEntry[];
  }) => void;
}

export const RequestParamsTab: React.FC<RequestParamsTabProps> = ({
  url,
  queryParams,
  pathParams,
  onChange,
}) => {
  const { colors } = useTheme();

  const handleQueryParamsChange = (nextQueryParams: QueryParamEntry[]) => {
    const nextUrl = syncUrlFromQueryParams(url, nextQueryParams);
    onChange({
      url: nextUrl,
      queryParams: nextQueryParams,
      pathParams,
    });
  };

  const handlePathParamUpdate = (index: number, patch: Partial<PathParamEntry>) => {
    const nextPathParams = pathParams.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item,
    );
    onChange({
      url,
      queryParams,
      pathParams: nextPathParams,
    });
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

  return (
    <div
      data-testid="request-params-tab"
      style={{ display: 'flex', flexDirection: 'column', gap: 18 }}
    >
      {/* Query Parameters Section */}
      <section>
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: colors.textMuted,
            marginBottom: 6,
            textTransform: 'uppercase',
          }}
        >
          Query Parameters
        </div>
        <KeyValueTable
          entries={queryParams}
          onChange={handleQueryParamsChange}
          keyPlaceholder="Parameter"
          valuePlaceholder="Value"
          testIdPrefix="query-params"
        />
      </section>

      {/* Path Parameters Section (:param or {param}) */}
      <section data-testid="path-params-section">
        <div
          style={{
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.04em',
            color: colors.textMuted,
            marginBottom: 6,
            textTransform: 'uppercase',
          }}
        >
          Path Variables (<code>:param</code> / <code>{'{param}'}</code>)
        </div>
        {pathParams.length === 0 ? (
          <div
            data-testid="empty-path-params-msg"
            style={{
              fontSize: 12,
              color: colors.textMuted,
              padding: '6px 2px',
            }}
          >
            Add <code>:paramName</code> or <code>{'{paramName}'}</code> to the request URL path to
            configure path variables.
          </div>
        ) : (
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
                  <th style={{ ...thStyle, width: '30%' }}>Path Variable</th>
                  <th style={{ ...thStyle, width: '40%' }}>Value</th>
                  <th style={{ ...thStyle, borderRight: 'none' }}>Description</th>
                </tr>
              </thead>
              <tbody>
                {pathParams.map((pp, idx) => (
                  <tr
                    key={pp.key}
                    className="aw-grid-row"
                    data-testid={`path-param-row-${pp.key}`}
                    style={{
                      borderBottom:
                        idx < pathParams.length - 1 ? `1px solid ${colors.borderSubtle}` : 'none',
                    }}
                  >
                    <td
                      style={{
                        padding: '0 10px',
                        fontFamily: 'monospace',
                        fontWeight: 600,
                        borderRight: `1px solid ${colors.borderSubtle}`,
                      }}
                    >
                      :{pp.key}
                    </td>
                    <td
                      className="aw-grid-cell"
                      style={{ padding: 0, borderRight: `1px solid ${colors.borderSubtle}` }}
                    >
                      <input
                        type="text"
                        className="aw-grid-input"
                        aria-label={`Path variable ${pp.key} value`}
                        data-testid={`path-param-value-${pp.key}`}
                        value={pp.value ?? ''}
                        placeholder={`Value for :${pp.key}`}
                        onChange={e => handlePathParamUpdate(idx, { value: e.target.value })}
                        style={cellInputStyle}
                      />
                    </td>
                    <td className="aw-grid-cell" style={{ padding: 0 }}>
                      <input
                        type="text"
                        className="aw-grid-input"
                        aria-label={`Path variable ${pp.key} description`}
                        data-testid={`path-param-desc-${pp.key}`}
                        value={pp.description ?? ''}
                        placeholder="Description"
                        onChange={e => handlePathParamUpdate(idx, { description: e.target.value })}
                        style={{ ...cellInputStyle, fontFamily: 'inherit' }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
