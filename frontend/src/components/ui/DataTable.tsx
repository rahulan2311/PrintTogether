import type { ReactNode } from 'react'

export interface Column<T> {
  key: string
  header: string
  className?: string
  render: (row: T) => ReactNode
}

interface DataTableProps<T> {
  columns: Column<T>[]
  rows: T[]
  getRowKey: (row: T) => string
  emptyState?: ReactNode
  mobileCard?: (row: T) => ReactNode
}

export function DataTable<T>({
  columns,
  rows,
  getRowKey,
  emptyState,
  mobileCard,
}: DataTableProps<T>) {
  if (rows.length === 0 && emptyState) {
    return <>{emptyState}</>
  }

  return (
    <>
      {mobileCard && (
        <div className="grid gap-3 md:hidden">
          {rows.map((row) => (
            <div key={getRowKey(row)}>{mobileCard(row)}</div>
          ))}
        </div>
      )}

      <div
        className={`${
          mobileCard ? 'hidden md:block' : 'block'
        } overflow-x-auto rounded-3xl border border-[#E6E9F4] bg-white shadow-[0_8px_28px_-14px_rgba(32,36,58,0.10)]`}
      >
        <table className="min-w-full divide-y divide-[#ECEFF8] text-left text-[15px]">
          <thead className="bg-[#F6F7FC]">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-5 py-4 text-xs font-bold tracking-wider text-[#68708A] uppercase whitespace-nowrap ${
                    col.className ?? ''
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0F2F8] bg-white">
            {rows.map((row) => (
              <tr key={getRowKey(row)} className="transition-colors hover:bg-[#F7F8FD]">
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-4 align-middle ${col.className ?? ''}`}>
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
