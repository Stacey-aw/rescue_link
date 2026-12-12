import { type ReactNode } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import { Button } from '@/components/ui/primitives/button';

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  onRowClick?: (row: T) => void;
  emptyMessage?: string;
  sortKey?: string;
  sortDir?: 'asc' | 'desc';
  onSort?: (key: string) => void;
}

export function DataTable<T extends { id: string }>({
  columns,
  data,
  onRowClick,
  emptyMessage = 'No records found.',
  sortKey,
  sortDir,
  onSort,
}: DataTableProps<T>) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="bg-secondary hover:bg-secondary">
          {columns.map((column) => (
            <TableHead key={column.key} scope="col" className={`h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground ${column.className || ''}`}>
              {column.sortable && onSort ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  className="-ml-2 h-8 gap-2 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground hover:text-foreground"
                  onClick={() => onSort(column.key)}
                  aria-label={`Sort by ${column.header}`}
                  aria-sort={sortKey === column.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                >
                  {column.header}
                  {sortKey === column.key
                    ? sortDir === 'asc' ? <ArrowUp /> : <ArrowDown />
                    : <ArrowUpDown className="opacity-60" />}
                </Button>
              ) : column.header}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {data.length === 0 ? (
          <TableRow>
            <TableCell colSpan={columns.length} className="h-24 px-4 text-center text-sm text-muted-foreground">
              {emptyMessage}
            </TableCell>
          </TableRow>
        ) : data.map((row) => (
          <TableRow
            key={row.id}
            onClick={() => onRowClick?.(row)}
            className={onRowClick ? 'cursor-pointer' : undefined}
          >
            {columns.map((column) => (
              <TableCell key={column.key} className={`px-4 py-4 text-sm ${column.className || ''}`}>
                {column.render ? column.render(row) : (row as Record<string, ReactNode>)[column.key]}
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
