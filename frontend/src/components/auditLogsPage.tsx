
import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Eye,
  Filter,
  RefreshCw,
  Search,
  X,
} from 'lucide-react'

import { http } from '../lib/http'
import { errorMessage } from '../lib/api'

interface AuditLog {
  id: number
  userId: number
  userName: string | null
  userEmail: string | null
  action: string
  targetTable: string
  targetId: number
  metadata: Record<string, unknown> | null
  createdAt: string | null
}

interface AuditPagination {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

interface AuditListEnvelope {
  status: 'success'
  data: {
    items: AuditLog[]
    pagination: AuditPagination
  }
}

interface AuditDetailEnvelope {
  status: 'success'
  data: AuditLog
}

interface AuditFilters {
  targetId: string
  userId: string
}

const PAGE_SIZE = 10

function formatDate(value: string | null): string {
  if (!value) return '-'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '-'

  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'medium',
  }).format(date)
}

function metadataValue(
  metadata: Record<string, unknown> | null,
  key: string,
): string {
  const value = metadata?.[key]

  if (value === undefined || value === null || value === '') {
    return '-'
  }

  return typeof value === 'string'
    ? value
    : JSON.stringify(value)
}

function ActionBadge({ action }: { action: string }) {
  const isLogin = action === 'LOGIN'
  const isLogout = action === 'LOGOUT'

  const style = isLogin
    ? 'bg-green-100 text-green-700'
    : isLogout
      ? 'bg-orange-100 text-orange-700'
      : 'bg-purple-100 text-purple-700'

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${style}`}
    >
      {action}
    </span>
  )
}

function ResultBadge({ result }: { result: string }) {
  const success = result.toLowerCase() === 'success'

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        success
          ? 'bg-green-100 text-green-700'
          : 'bg-red-100 text-red-700'
      }`}
    >
      {result || '-'}
    </span>
  )
}

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [pagination, setPagination] = useState<AuditPagination>({
    page: 1,
    pageSize: PAGE_SIZE,
    total: 0,
    totalPages: 0,
  })

  const [page, setPage] = useState(1)
  const [targetIdInput, setTargetIdInput] = useState('')
  const [userIdInput, setUserIdInput] = useState('')

  const [filters, setFilters] = useState<AuditFilters>({
    targetId: '',
    userId: '',
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [detailOpen, setDetailOpen] = useState(false)

  // Mengambil daftar audit dari backend.
  useEffect(() => {
    let cancelled = false

    async function loadAuditLogs() {
      try {
        setLoading(true)
        setError('')

        const params: Record<string, number> = {
          page,
          pageSize: PAGE_SIZE,
        }

        if (filters.targetId.trim()) {
          params.targetId = Number(filters.targetId)
        }

        if (filters.userId.trim()) {
          params.userId = Number(filters.userId)
        }

        const response = await http.get<AuditListEnvelope>(
          '/audit-logs',
          { params },
        )

        if (response.data.status !== 'success') {
          throw new Error('Respons daftar audit tidak valid.')
        }

        if (!cancelled) {
          setLogs(response.data.data.items)
          setPagination(response.data.data.pagination)
        }
      } catch (err) {
        if (!cancelled) {
          setError(errorMessage(err))
          setLogs([])
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadAuditLogs()

    return () => {
      cancelled = true
    }
  }, [page, filters, reloadKey])

  // Menerapkan filter targetId dan userId.
  function handleApplyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    setPage(1)
    setFilters({
      targetId: targetIdInput.trim(),
      userId: userIdInput.trim(),
    })
  }

  // Menghapus seluruh filter.
  function handleResetFilters() {
    setTargetIdInput('')
    setUserIdInput('')
    setFilters({
      targetId: '',
      userId: '',
    })
    setPage(1)
  }

  // Mengambil detail audit berdasarkan ID.
  async function handleViewDetail(id: number) {
    try {
      setDetailOpen(true)
      setSelectedLog(null)
      setDetailError('')
      setDetailLoading(true)

      const response = await http.get<AuditDetailEnvelope>(
        `/audit-logs/${id}`,
      )

      if (response.data.status !== 'success') {
        throw new Error('Respons detail audit tidak valid.')
      }

      setSelectedLog(response.data.data)
    } catch (err) {
      setDetailError(errorMessage(err))
    } finally {
      setDetailLoading(false)
    }
  }

  function closeDetail() {
    setDetailOpen(false)
    setSelectedLog(null)
    setDetailError('')
  }

  const totalPages = Math.max(1, pagination.totalPages)

  return (
    <section className="min-h-[70vh]">
      {/* Header */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-primary">
            <Activity size={22} />
            <span className="text-sm font-bold uppercase tracking-wider">
              Sistem Audit
            </span>
          </div>

          <h1 className="text-3xl font-bold">
            Audit Log
          </h1>

          <p className="mt-2 text-sm text-text-muted">
            Riwayat aktivitas pengguna dan perubahan sistem.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((value) => value + 1)}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-semibold hover:bg-surface-muted disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* Ringkasan */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <p className="text-sm text-text-muted">
            Total catatan audit
          </p>

          <p className="mt-2 text-3xl font-bold">
            {loading ? '...' : pagination.total}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface p-5 shadow-card">
          <p className="text-sm text-text-muted">
            Halaman aktif
          </p>

          <p className="mt-2 text-3xl font-bold">
            {pagination.page} / {totalPages}
          </p>
        </div>
      </div>

      {/* Filter */}
      <form
        onSubmit={handleApplyFilters}
        className="mb-6 rounded-xl border border-border bg-surface p-5 shadow-card"
      >
        <div className="mb-4 flex items-center gap-2">
          <Filter size={19} className="text-primary" />
          <h2 className="font-bold">Filter Audit Log</h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="audit-target-id"
              className="mb-2 block text-sm font-medium"
            >
              Target ID
            </label>

            <input
              id="audit-target-id"
              type="number"
              min="1"
              step="1"
              value={targetIdInput}
              onChange={(event) => setTargetIdInput(event.target.value)}
              placeholder="Contoh: 1"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 outline-none focus:border-primary"
            />
          </div>

          <div>
            <label
              htmlFor="audit-user-id"
              className="mb-2 block text-sm font-medium"
            >
              User ID
            </label>

            <input
              id="audit-user-id"
              type="number"
              min="1"
              step="1"
              value={userIdInput}
              onChange={(event) => setUserIdInput(event.target.value)}
              placeholder="Contoh: 1"
              className="w-full rounded-lg border border-border bg-surface px-4 py-2.5 outline-none focus:border-primary"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
          >
            <Search size={16} />
            Terapkan Filter
          </button>

          <button
            type="button"
            onClick={handleResetFilters}
            className="rounded-lg border border-border px-5 py-2.5 text-sm font-semibold hover:bg-surface-muted"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="mb-6 rounded-xl border border-danger/20 bg-danger-bg p-5">
          <p className="font-semibold text-danger">
            Gagal memuat Audit Log
          </p>

          <p className="mt-1 text-sm text-danger">
            {error}
          </p>
        </div>
      )}

      {/* Tabel */}
      <div className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-bold">Daftar Aktivitas</h2>
          <p className="mt-1 text-xs text-text-muted">
            Data diurutkan berdasarkan waktu terbaru.
          </p>
        </div>

        {loading ? (
          <div className="p-12 text-center text-text-muted">
            Memuat data audit...
          </div>
        ) : !error && logs.length === 0 ? (
          <div className="p-12 text-center">
            <Activity
              size={32}
              className="mx-auto mb-3 text-text-muted"
            />
            <p className="font-semibold">
              Tidak ada catatan audit.
            </p>
            <p className="mt-1 text-sm text-text-muted">
              Coba ubah filter pencarian.
            </p>
          </div>
        ) : !error ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-surface-muted text-text-muted">
                  <tr>
                    <th className="px-5 py-4 font-semibold">
                      Waktu
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Pengguna
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Action
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Target
                    </th>
                    <th className="px-5 py-4 font-semibold">
                      Hasil
                    </th>
                    <th className="px-5 py-4 text-center font-semibold">
                      Detail
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-border">
                  {logs.map((log) => (
                    <tr
                      key={log.id}
                      className="transition hover:bg-surface-muted/60"
                    >
                      <td className="px-5 py-4 whitespace-nowrap">
                        {formatDate(log.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold">
                          {log.userName || 'Pengguna tidak ditemukan'}
                        </p>
                        <p className="mt-1 text-xs text-text-muted">
                          {log.userEmail || '-'}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <ActionBadge action={log.action} />
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium">
                          {log.targetTable}
                        </p>
                        <p className="mt-1 text-xs text-text-muted">
                          ID: {log.targetId}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <ResultBadge
                          result={metadataValue(log.metadata, 'result')}
                        />
                      </td>

                      <td className="px-5 py-4 text-center">
                        <button
                          type="button"
                          onClick={() => void handleViewDetail(log.id)}
                          aria-label={`Lihat detail audit ${log.id}`}
                          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-surface-muted"
                        >
                          <Eye size={15} />
                          Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border px-5 py-4">
              <p className="text-sm text-text-muted">
                Menampilkan {logs.length} dari {pagination.total} catatan
              </p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  className="rounded-lg border border-border p-2 hover:bg-surface-muted disabled:opacity-40"
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft size={18} />
                </button>

                <span className="text-sm font-semibold">
                  {pagination.page} / {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages || loading}
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  className="rounded-lg border border-border p-2 hover:bg-surface-muted disabled:opacity-40"
                  aria-label="Halaman berikutnya"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Modal Detail */}
      {detailOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
          onClick={closeDetail}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="audit-detail-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-surface p-6 shadow-dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2
                  id="audit-detail-title"
                  className="text-xl font-bold"
                >
                  Detail Audit Log
                </h2>
                <p className="mt-1 text-sm text-text-muted">
                  Informasi lengkap aktivitas pengguna.
                </p>
              </div>

              <button
                type="button"
                onClick={closeDetail}
                className="rounded-lg p-2 hover:bg-surface-muted"
                aria-label="Tutup detail"
              >
                <X size={20} />
              </button>
            </div>

            {detailLoading && (
              <div className="py-12 text-center text-text-muted">
                Memuat detail audit...
              </div>
            )}

            {detailError && (
              <div className="rounded-lg border border-danger/20 bg-danger-bg p-4 text-sm text-danger">
                {detailError}
              </div>
            )}

            {selectedLog && (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-lg bg-surface-muted p-4">
                    <p className="text-xs text-text-muted">
                      Audit ID
                    </p>
                    <p className="mt-1 font-bold">
                      #{selectedLog.id}
                    </p>
                  </div>

                  <div className="rounded-lg bg-surface-muted p-4">
                    <p className="text-xs text-text-muted">
                      Waktu
                    </p>
                    <p className="mt-1 text-sm font-semibold">
                      {formatDate(selectedLog.createdAt)}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold">
                    Informasi Pengguna
                  </h3>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-text-muted">
                        Nama
                      </p>
                      <p className="mt-1 font-medium">
                        {selectedLog.userName || '-'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        Email
                      </p>
                      <p className="mt-1 break-all font-medium">
                        {selectedLog.userEmail || '-'}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        User ID
                      </p>
                      <p className="mt-1 font-medium">
                        {selectedLog.userId}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        Role
                      </p>
                      <p className="mt-1 font-medium">
                        {metadataValue(selectedLog.metadata, 'role')}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold">
                    Informasi Aktivitas
                  </h3>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className="text-xs text-text-muted">
                        Action
                      </p>
                      <div className="mt-2">
                        <ActionBadge action={selectedLog.action} />
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        Hasil
                      </p>
                      <div className="mt-2">
                        <ResultBadge
                          result={metadataValue(selectedLog.metadata, 'result')}
                        />
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        Target Table
                      </p>
                      <p className="mt-1 font-medium">
                        {selectedLog.targetTable}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        Target ID
                      </p>
                      <p className="mt-1 font-medium">
                        {selectedLog.targetId}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold">
                    Informasi Request
                  </h3>

                  <div className="space-y-3 rounded-lg bg-surface-muted p-4">
                    <div>
                      <p className="text-xs text-text-muted">
                        IP Address
                      </p>
                      <p className="mt-1 break-all font-mono text-sm">
                        {metadataValue(selectedLog.metadata, 'ip_address')}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-text-muted">
                        User Agent
                      </p>
                      <p className="mt-1 break-all text-sm leading-relaxed">
                        {metadataValue(selectedLog.metadata, 'user_agent')}
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="mb-3 font-bold">
                    Metadata JSON
                  </h3>

                  <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-green-300">
                    {JSON.stringify(selectedLog.metadata, null, 2) ?? 'null'}
                  </pre>
                </div>
              </div>
            )}

            <div className="mt-6 flex justify-end border-t border-border pt-4">
              <button
                type="button"
                onClick={closeDetail}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
