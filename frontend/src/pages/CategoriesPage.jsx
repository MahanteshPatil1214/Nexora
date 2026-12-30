import { useEffect, useState } from 'react'
import { createCategory, listCategories, updateCategory } from '../api/categories.js'
import { listDepartments } from '../api/departments.js'
import { getApiError } from '../api/errors.js'

const inputClass =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'

export default function CategoriesPage() {
  const [categories, setCategories] = useState([])
  const [departments, setDepartments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')
  const [newName, setNewName] = useState('')
  const [newDepartmentId, setNewDepartmentId] = useState('')
  const [creating, setCreating] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editDepartmentId, setEditDepartmentId] = useState('')
  const [savingId, setSavingId] = useState(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([listCategories(), listDepartments()])
      .then(([categoryData, departmentData]) => {
        if (cancelled) return
        setCategories(categoryData)
        setDepartments(departmentData)
      })
      .catch((err) => {
        if (!cancelled) setError(getApiError(err, 'Unable to load categories.'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function sortCategories(list) {
    return [...list].sort((a, b) => a.name.localeCompare(b.name))
  }

  async function handleCreate(event) {
    event.preventDefault()
    setError('')
    setFlash('')
    const name = newName.trim()
    if (!name) {
      setError('Category name is required.')
      return
    }
    if (!newDepartmentId) {
      setError('Please select a department.')
      return
    }
    setCreating(true)
    try {
      const created = await createCategory(name, Number(newDepartmentId))
      setCategories((current) => sortCategories([...current, created]))
      setNewName('')
      setFlash(`Category "${created.name}" added.`)
    } catch (err) {
      setError(getApiError(err, 'Unable to create the category.'))
    } finally {
      setCreating(false)
    }
  }

  function startEdit(category) {
    setEditingId(category.id)
    setEditName(category.name)
    setEditDepartmentId(String(category.departmentId))
    setError('')
    setFlash('')
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName('')
    setEditDepartmentId('')
  }

  async function handleSave(category) {
    setError('')
    setFlash('')
    const name = editName.trim()
    if (!name) {
      setError('Category name is required.')
      return
    }
    if (!editDepartmentId) {
      setError('Please select a department.')
      return
    }
    setSavingId(category.id)
    try {
      const updated = await updateCategory(category.id, name, Number(editDepartmentId))
      setCategories((current) =>
        sortCategories(current.map((item) => (item.id === updated.id ? updated : item))),
      )
      cancelEdit()
      setFlash(`Category "${updated.name}" updated.`)
    } catch (err) {
      setError(getApiError(err, 'Unable to update the category.'))
    } finally {
      setSavingId(null)
    }
  }

  return (
    <div className="mx-auto max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Categories</h1>
        <p className="mt-1 text-sm text-slate-600">
          Group request types by department. Requesters choose a category when submitting.
        </p>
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

      {!loading && departments.length === 0 && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Create at least one department before adding categories.
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="mb-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="min-w-[180px] flex-1">
          <label htmlFor="new-category" className="block text-sm font-medium text-slate-700">
            New category
          </label>
          <input
            id="new-category"
            type="text"
            maxLength={100}
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
            placeholder="e.g. Electrical"
            className={`mt-1 w-full ${inputClass}`}
          />
        </div>
        <div className="min-w-[180px]">
          <label htmlFor="new-category-department" className="block text-sm font-medium text-slate-700">
            Department
          </label>
          <select
            id="new-category-department"
            value={newDepartmentId}
            onChange={(event) => setNewDepartmentId(event.target.value)}
            className={`mt-1 w-full ${inputClass}`}
          >
            <option value="">Select department</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={creating || departments.length === 0}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {creating ? 'Adding...' : 'Add Category'}
        </button>
      </form>

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
          Loading categories...
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No categories yet.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {categories.map((category) => {
                  const isEditing = editingId === category.id
                  return (
                    <tr key={category.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={100}
                            value={editName}
                            onChange={(event) => setEditName(event.target.value)}
                            aria-label={`New name for ${category.name}`}
                            className={`w-full max-w-xs ${inputClass}`}
                            autoFocus
                          />
                        ) : (
                          <span className="font-medium text-slate-900">{category.name}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isEditing ? (
                          <select
                            value={editDepartmentId}
                            onChange={(event) => setEditDepartmentId(event.target.value)}
                            aria-label={`Department for ${category.name}`}
                            className={`w-full max-w-xs ${inputClass}`}
                          >
                            {departments.map((department) => (
                              <option key={department.id} value={department.id}>
                                {department.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-slate-600">{category.departmentName}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={cancelEdit}
                              disabled={savingId === category.id}
                              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSave(category)}
                              disabled={savingId === category.id}
                              className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                            >
                              {savingId === category.id ? 'Saving...' : 'Save'}
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(category)}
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
        </div>
      )}
    </div>
  )
}
