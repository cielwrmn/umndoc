import React from 'react'
import './Table.scss'

interface Column {
  key: string
  header: string
  sortable?: boolean
  render?: (value: any, row: any) => React.ReactNode
  width?: string
}

interface TableProps {
  columns: Column[]
  data: any[]
  className?: string
  onRowClick?: (row: any) => void
  emptyMessage?: string
  // Pagination props
  pagination?: boolean
  itemsPerPage?: number
  currentPage?: number
  onPageChange?: (page: number) => void
  onItemsPerPageChange?: (itemsPerPage: number) => void // TAMBAHKAN INI
  showPageNumbers?: boolean
  itemsPerPageOptions?: number[] // Opsional: custom options
}

const Table: React.FC<TableProps> = ({
  columns,
  data,
  className = '',
  onRowClick,
  emptyMessage = 'No data available',
  // Pagination props dengan default values
  pagination = false,
  itemsPerPage = 10,
  currentPage = 1,
  onPageChange,
  onItemsPerPageChange, // TAMBAHKAN INI
  showPageNumbers = true,
  itemsPerPageOptions = [5, 10, 20, 50, 100], // Default options
}) => {
  const [sortConfig, setSortConfig] = React.useState<{
    key: string
    direction: 'asc' | 'desc'
  } | null>(null)

  // Calculate pagination
  const totalPages = Math.ceil(data.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage

  // Get data for current page
  const paginatedData = pagination ? data.slice(startIndex, endIndex) : data

  // Handle page change
  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages && onPageChange) {
      onPageChange(page)
    }
  }

  // Handle items per page change
  const handleItemsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newItemsPerPage = parseInt(e.target.value, 10)

    // Panggil callback jika ada
    if (onItemsPerPageChange) {
      onItemsPerPageChange(newItemsPerPage)
    }

    // Jika tidak ada callback, kita bisa tetap ke page 1
    if (onPageChange) {
      onPageChange(1) // Reset ke halaman 1
    }
  }

  // Generate page numbers for display
  const getPageNumbers = () => {
    const pageNumbers = []
    const maxPagesToShow = 5

    if (totalPages <= maxPagesToShow) {
      // Show all pages
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i)
      }
    } else {
      // Show limited pages with ellipsis
      if (currentPage <= 3) {
        // Near the beginning
        for (let i = 1; i <= 4; i++) {
          pageNumbers.push(i)
        }
        pageNumbers.push('...')
        pageNumbers.push(totalPages)
      } else if (currentPage >= totalPages - 2) {
        // Near the end
        pageNumbers.push(1)
        pageNumbers.push('...')
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pageNumbers.push(i)
        }
      } else {
        // In the middle
        pageNumbers.push(1)
        pageNumbers.push('...')
        pageNumbers.push(currentPage - 1)
        pageNumbers.push(currentPage)
        pageNumbers.push(currentPage + 1)
        pageNumbers.push('...')
        pageNumbers.push(totalPages)
      }
    }

    return pageNumbers
  }

  // Sort logic (apply to full data, then paginate)
  const sortedData = React.useMemo(() => {
    if (!sortConfig) return data

    return [...data].sort((a, b) => {
      const aValue = a[sortConfig.key]
      const bValue = b[sortConfig.key]

      if (aValue < bValue) {
        return sortConfig.direction === 'asc' ? -1 : 1
      }
      if (aValue > bValue) {
        return sortConfig.direction === 'asc' ? 1 : -1
      }
      return 0
    })
  }, [data, sortConfig])

  // Use sorted data for pagination
  const sortedPaginatedData = pagination ? sortedData.slice(startIndex, endIndex) : sortedData

  const handleSort = (key: string) => {
    let direction: 'asc' | 'desc' = 'asc'

    if (sortConfig && sortConfig.key === key) {
      direction = sortConfig.direction === 'asc' ? 'desc' : 'asc'
    }

    setSortConfig({ key, direction })
  }

  const renderCell = (row: any, column: Column) => {
    const value = row[column.key]

    if (column.render) {
      return column.render(value, row)
    }

    return value || '-'
  }

  if (data.length === 0) {
    return (
      <div className={`table-empty ${className}`}>
        <div className='empty-message'>
          <svg className='empty-icon' fill='none' viewBox='0 0 24 24' stroke='currentColor'>
            <path
              strokeLinecap='round'
              strokeLinejoin='round'
              strokeWidth={1.5}
              d='M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z'
            />
          </svg>
          <p>{emptyMessage}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`table-container ${className}`}>
      {/* Table info */}
      {pagination && (
        <div className='table-info'>
          <div className='table-summary'>
            Showing {startIndex + 1} to {Math.min(endIndex, data.length)} of {data.length} entries
          </div>

          {/* TAMPILKAN items-per-page selector MESKIPUN totalPages <= 1 */}
          <div className='items-per-page'>
            <span>Items per page: </span>
            <select
              value={itemsPerPage}
              onChange={handleItemsPerPageChange}
              className='page-select'
            >
              {itemsPerPageOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div className='table-wrapper'>
        <table className='table'>
          <thead className='table-header'>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={`table-header-cell ${column.sortable ? 'sortable' : ''}`}
                  style={{ width: column.width }}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div className='header-content'>
                    <span>{column.header}</span>
                    {column.sortable && (
                      <span className='sort-indicator'>
                        {sortConfig?.key === column.key
                          ? sortConfig.direction === 'asc'
                            ? '↑'
                            : '↓'
                          : '↕'}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className='table-body'>
            {sortedPaginatedData.map((row, index) => (
              <tr
                key={index}
                className={`table-row ${onRowClick ? 'clickable' : ''}`}
                onClick={() => onRowClick && onRowClick(row)}
              >
                {columns.map((column) => (
                  <td key={column.key} className='table-cell'>
                    {renderCell(row, column)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      {pagination && totalPages > 1 && (
        <div className='table-pagination'>
          <button
            className={`pagination-btn ${currentPage === 1 ? 'disabled' : ''}`}
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
          >
            ← Previous
          </button>

          {showPageNumbers && (
            <div className='page-numbers'>
              {getPageNumbers().map((page, index) => (
                <React.Fragment key={index}>
                  {page === '...' ? (
                    <span className='page-ellipsis'>...</span>
                  ) : (
                    <button
                      className={`page-number ${currentPage === page ? 'active' : ''}`}
                      onClick={() => handlePageChange(page as number)}
                    >
                      {page}
                    </button>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}

          <div className='page-info'>
            Page {currentPage} of {totalPages}
          </div>

          <button
            className={`pagination-btn ${currentPage === totalPages ? 'disabled' : ''}`}
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}

export default Table
