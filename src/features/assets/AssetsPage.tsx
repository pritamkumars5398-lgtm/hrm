import { useState, useEffect, useCallback } from 'react'
import { Laptop, Plus, Search, Trash2, AlertCircle, X } from 'lucide-react'
import { assetService, ASSET_CATEGORIES, type Asset } from '@/services/assetService'
import { employeeService, type Employee } from '@/services/employeeService'
import { apiErrorMessage } from '@/services/apiClient'
import { useAuthStore } from '@/features/auth/store/authStore'
import { hasPermission } from '@/shared/config/navigation'

export default function AssetsPage() {
  const user = useAuthStore((s) => s.user)
  // Same rule as the API: the module's manage key, or HR's employees.manage.
  const canManage =
    hasPermission(user?.permissions, 'assets.manage') ||
    hasPermission(user?.permissions, 'employees.manage')

  const [assets, setAssets] = useState<Asset[]>([])
  const [employees, setEmployees] = useState<Employee[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)

  // Add form
  const [showAddModal, setShowAddModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<Asset['category']>('Laptop')
  const [serialNumber, setSerialNumber] = useState('')
  const [assetTag, setAssetTag] = useState('')

  // Assign dialog
  const [assigning, setAssigning] = useState<Asset | null>(null)
  const [assigneeId, setAssigneeId] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (canManage) {
        setAssets(await assetService.listAssets())
        // The picker needs the directory. Failing to load it only blocks assigning.
        employeeService
          .getAll({ pageSize: 1000 }, 'ACTIVE')
          .then((people) => setEmployees(people.rows))
          .catch((err) =>
            setError(apiErrorMessage(err, 'Could not load employees, so assets cannot be assigned.')),
          )
      } else {
        setAssets(await assetService.listMyAssets())
      }
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not load assets.'))
    } finally {
      setLoading(false)
    }
  }, [canManage])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || submitting) return
    setSubmitting(true)
    setFormError(null)
    try {
      const created = await assetService.createAsset({
        name: name.trim(),
        category,
        serialNumber: serialNumber.trim() || undefined,
        assetTag: assetTag.trim() || undefined,
      })
      setAssets((prev) => [{ ...created, assignedTo: created.assignedTo ?? 'Unassigned' }, ...prev])
      setName('')
      setSerialNumber('')
      setAssetTag('')
      setShowAddModal(false)
    } catch (err) {
      setFormError(apiErrorMessage(err, 'Could not add the asset.'))
    } finally {
      setSubmitting(false)
    }
  }

  /** Optimistic status change; rolls back and shows the error if the server refuses. */
  const changeStatus = async (asset: Asset, status: Asset['status'], assignedToId?: string) => {
    const assignedName =
      status === 'ASSIGNED'
        ? (employees.find((p) => p.id === assignedToId)?.name ?? 'Assigned')
        : 'Unassigned'
    const before = asset
    setBusyId(asset.id)
    setError(null)
    setAssets((prev) =>
      prev.map((a) =>
        a.id === asset.id
          ? { ...a, status, assignedToId: assignedToId ?? null, assignedTo: assignedName }
          : a,
      ),
    )
    try {
      await assetService.updateAssetStatus(asset.id, status, assignedToId)
    } catch (err) {
      setAssets((prev) => prev.map((a) => (a.id === before.id ? before : a)))
      setError(apiErrorMessage(err, 'Could not update the asset.'))
    } finally {
      setBusyId(null)
    }
  }

  const onStatusSelect = (asset: Asset, status: Asset['status']) => {
    if (status === asset.status) return
    if (status === 'ASSIGNED') {
      setAssigneeId('')
      setAssigning(asset)
      return
    }
    void changeStatus(asset, status)
  }

  const confirmAssign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!assigning || !assigneeId) return
    const asset = assigning
    setAssigning(null)
    await changeStatus(asset, 'ASSIGNED', assigneeId)
  }

  const handleDelete = async (asset: Asset) => {
    if (!window.confirm(`Delete asset "${asset.name}"? This cannot be undone.`)) return
    setBusyId(asset.id)
    setError(null)
    try {
      await assetService.deleteAsset(asset.id)
      setAssets((prev) => prev.filter((a) => a.id !== asset.id))
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the asset.'))
    } finally {
      setBusyId(null)
    }
  }

  const q = search.toLowerCase()
  const filtered = assets.filter(
    (a) =>
      a.name.toLowerCase().includes(q) ||
      a.assetTag.toLowerCase().includes(q) ||
      (a.assignedTo ?? '').toLowerCase().includes(q),
  )

  const assignedCount = assets.filter((a) => a.status === 'ASSIGNED').length
  const availableCount = assets.filter((a) => a.status === 'AVAILABLE').length
  const repairCount = assets.filter((a) => a.status === 'REPAIR').length

  return (
    <div className="space-y-6">
      {/* Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 to-blue-950 text-white p-6 rounded-2xl border border-blue-500/20 shadow-xl">
        <div>
          <div className="flex items-center gap-2 text-blue-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <Laptop size={14} /> Company assets
          </div>
          <h1 className="text-2xl font-bold font-display">
            {canManage ? 'Asset inventory' : 'My assets'}
          </h1>
          <p className="text-slate-300 text-sm mt-1">
            {canManage
              ? 'Track devices and licences, who has them, and what is in repair.'
              : 'Devices and licences the company has given you.'}
          </p>
        </div>
        {canManage && (
          <button
            onClick={() => {
              setFormError(null)
              setShowAddModal(true)
            }}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-400 text-white font-bold px-4 py-2.5 rounded-xl transition cursor-pointer text-xs"
          >
            <Plus size={16} /> Add asset
          </button>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
          <button onClick={() => void loadData()} className="font-bold underline cursor-pointer">
            Try again
          </button>
        </div>
      )}

      {/* Metrics */}
      {canManage && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl">
            <span className="text-muted text-xs font-medium">Total</span>
            <p className="text-2xl font-bold text-ink mt-1">{assets.length}</p>
          </div>
          <div className="bg-white p-4 rounded-xl">
            <span className="text-muted text-xs font-medium">Assigned</span>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{assignedCount}</p>
          </div>
          <div className="bg-white p-4 rounded-xl">
            <span className="text-muted text-xs font-medium">Available</span>
            <p className="text-2xl font-bold text-blue-600 mt-1">{availableCount}</p>
          </div>
          <div className="bg-white p-4 rounded-xl">
            <span className="text-muted text-xs font-medium">In repair</span>
            <p className="text-2xl font-bold text-amber-600 mt-1">{repairCount}</p>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl p-4 space-y-4">
        <div className="relative w-full sm:w-72">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            type="text"
            placeholder="Search by tag, name, or employee..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-hairline focus:border-blue-500 focus:outline-none bg-wash/30"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-wash border-b border-hairline text-muted font-semibold uppercase text-[10px]">
              <tr>
                <th className="p-3">Tag</th>
                <th className="p-3">Asset</th>
                <th className="p-3">Category</th>
                <th className="p-3">Assigned to</th>
                <th className="p-3">Status</th>
                {canManage && <th className="p-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {loading && assets.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted">
                    Loading assets…
                  </td>
                </tr>
              )}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted">
                    {canManage ? 'No assets yet.' : 'No assets are assigned to you.'}
                  </td>
                </tr>
              )}
              {filtered.map((asset) => (
                <tr key={asset.id} className="hover:bg-wash/30 transition">
                  <td className="p-3 font-mono font-bold text-blue-600">{asset.assetTag}</td>
                  <td className="p-3 font-semibold text-ink">
                    <div>{asset.name}</div>
                    <div className="text-[10px] text-muted font-mono">{asset.serialNumber}</div>
                  </td>
                  <td className="p-3 text-muted">{asset.category}</td>
                  <td className="p-3 font-medium text-ink">{asset.assignedTo || 'Unassigned'}</td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        asset.status === 'ASSIGNED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : asset.status === 'AVAILABLE'
                            ? 'bg-blue-100 text-blue-800'
                            : asset.status === 'REPAIR'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {asset.status}
                    </span>
                  </td>
                  {canManage && (
                    <td className="p-3 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <select
                          value={asset.status}
                          disabled={busyId === asset.id}
                          onChange={(e) => onStatusSelect(asset, e.target.value as Asset['status'])}
                          className="text-[10px] font-semibold bg-wash border border-hairline rounded px-2 py-1 focus:outline-none"
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="ASSIGNED">Assign to…</option>
                          <option value="REPAIR">In repair</option>
                          <option value="RETIRED">Retired</option>
                        </select>
                        <button
                          disabled={busyId === asset.id}
                          onClick={() => void handleDelete(asset)}
                          className="p-1 text-slate-400 hover:text-rose-600 transition cursor-pointer disabled:opacity-50"
                          title="Delete asset"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-ink">Add asset</h3>
              <button onClick={() => setShowAddModal(false)} className="p-1 text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAdd} className="space-y-4 text-xs">
              {formError && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-muted font-semibold mb-1">Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MacBook Pro 14"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-muted font-semibold mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as Asset['category'])}
                  className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-blue-500 focus:outline-none"
                >
                  {ASSET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-muted font-semibold mb-1">Serial number</label>
                  <input
                    type="text"
                    placeholder="Optional"
                    value={serialNumber}
                    onChange={(e) => setSerialNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-muted font-semibold mb-1">Asset tag</label>
                  <input
                    type="text"
                    placeholder="Made for you if empty"
                    value={assetTag}
                    onChange={(e) => setAssetTag(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
              <p className="text-[11px] text-muted">New assets start as Available. Assign them from the list.</p>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold transition"
                >
                  {submitting ? 'Saving…' : 'Save asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign modal */}
      {assigning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 backdrop-blur-xs p-4">
          <div className="bg-white w-full max-w-md p-6 rounded-2xl shadow-xl border border-hairline">
            <h3 className="text-base font-bold text-ink mb-1">Assign “{assigning.name}”</h3>
            <p className="text-xs text-muted mb-4">The employee gets a notification.</p>
            <form onSubmit={confirmAssign} className="space-y-3 text-xs">
              <select
                required
                value={assigneeId}
                onChange={(e) => setAssigneeId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-hairline focus:border-blue-500 focus:outline-none"
              >
                <option value="">Choose an employee</option>
                {employees.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                    {p.department ? ` · ${p.department}` : ''}
                  </option>
                ))}
              </select>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssigning(null)}
                  className="px-4 py-2 rounded-lg border border-hairline text-muted hover:bg-wash font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!assigneeId}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold"
                >
                  Assign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
