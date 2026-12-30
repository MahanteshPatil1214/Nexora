import { useEffect, useState } from 'react'
import { createDepartment, listDepartments, updateDepartment } from '../api/departments.js'
import { getApiError } from '../api/errors.js'

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    listDepartments()
      .then((data) => {
        if (!cancelled) setDepartments(data)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load departments.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function sortByName(list) {
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function handleCreate(event) {
    event.preventDefault()
    setError('')
    setFlash('')
    const name = newName.trim()
    if (!name) {
      setError('Department name is required.')
      return
    }
    setCreating(true)
    try {
      const created = await createDepartment(name)
      setDepartments((current) => sortByName([...current, created]))
      setNewName('')
      setFlash(`Department "${created.name}" added.`)
    } catch (err) {
      setError(getApiError(err, 'Unable to create the department.'))
    } finally {
      setCreating(false)
    }
  }

  function startEdit(department) {
    setEditingId(department.id)
    setEditName(department.name)
    setError('')
    setFlash('')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName('')
  }

  async function handleSave(department) {
    setError('')
    setFlash('')
    const name = editName.trim()
    if (!name) {
      setError('Department name is required.')
      return
    }
    setSavingId(department.id)
    try {
      const updated = await updateDepartment(department.id, name)
      setDepartments((current) =>
        sortByName(current.map((item) => (item.id === updated.id ? updated : item))),
      )
      cancelEdit()
      setFlash(`Department renamed to "${updated.name}".`)
    } catch (err) {
      setError(getApiError(err, 'Unable to update the department.'))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Departments</h1>
        <p className="mt-1 text-sm text-slate-600">Organise categories under departments.</p>
      </div>

      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
      {flash && (
        <div role="status" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {flash}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="min-w-[200px] flex-1">
          <label htmlFor="new-department" className="block text-sm font-medium text-slate-700">
            New department
          </label>
          <input
            id="new-department"
            type="text"
            maxLength={100}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="e.g. Information Technology"
            className={`mt-1 w-full ${inputClass}`}
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {creating ? 'Adding...' : 'Add Department'}
        </button>
      </form>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading departments...
        </div>
      ) : departments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No departments yet. Add the first one above.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {departments.map((department) => {
                const isEditing = editingId === department.id
                return (
                  <tr key={department.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          type="text"
                          maxLength={100}
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          aria-label={`New name for ${department.name}`}
                          className={`w-full max-w-sm ${inputClass}`}
                          autoFocus
                        />
                      ) : (
                        <span className="font-medium text-slate-900">{department.name}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={cancelEdit}
                            disabled={savingId === department.id}
                            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSave(department)}
                            disabled={savingId === department.id}
                            className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                          >
                            {savingId === department.id ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => startEdit(department)}
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
