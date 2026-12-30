import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { listCategories } from '../api/categories.js'
import { getApiError, getFieldErrors } from '../api/errors.js'
import { createRequest, uploadAttachment } from '../api/requests.js'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png']

const inputClass =
  'mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200'

export default function NewRequestPage() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [categoriesLoading, setCategoriesLoading] = useState(true)
  const [categoriesError, setCategoriesError] = useState('')
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    location: '',
    priority: 'MEDIUM',
  })
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [image, setImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [imageError, setImageError] = useState('')

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview)
    }
  }, [imagePreview])

  useEffect(() => {
    let cancelled = false
    listCategories()
      .then((data) => {
        if (!cancelled) setCategories(data)
      })
      .catch((err) => {
        if (!cancelled) setCategoriesError(getApiError(err, 'Unable to load categories.'))
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  function updateField(field) {
    return (event) => {
      setForm((current) => ({ ...current, [field]: event.target.value }))
      setFieldErrors((current) => ({ ...current, [field]: undefined }))
    }
  }

  function handleImageChange(event) {
    const file = event.target.files?.[0] || null
    setImageError('')
    if (!file) {
      setImage(null)
      setImagePreview('')
      return
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setImageError('Only JPG and PNG images are allowed.')
      event.target.value = ''
      setImage(null)
      setImagePreview('')
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setImageError('Image must be 5 MB or smaller.')
      event.target.value = ''
      setImage(null)
      setImagePreview('')
      return
    }
    setImage(file)
    setImagePreview(URL.createObjectURL(file))
  }

  function removeImage() {
    setImage(null)
    setImagePreview('')
    setImageError('')
  }

  function validate() {
    const errors = {}
    if (!form.title.trim()) errors.title = 'Title is required.'
    else if (form.title.trim().length > 150) errors.title = 'Title must be at most 150 characters.'
    if (!form.description.trim()) errors.description = 'Description is required.'
    else if (form.description.trim().length > 2000) {
      errors.description = 'Description must be at most 2000 characters.'
    }
    if (!form.categoryId) errors.categoryId = 'Please choose a category.'
    if (!form.location.trim()) errors.location = 'Location is required.'
    else if (form.location.trim().length > 150) errors.location = 'Location must be at most 150 characters.'
    return errors
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    const clientErrors = validate()
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors)
      return
    }

    setSubmitting(true)
    try {
      const created = await createRequest({
        title: form.title.trim(),
        description: form.description.trim(),
        categoryId: Number(form.categoryId),
        location: form.location.trim(),
        priority: form.priority,
      })
      if (image) {
        try {
          await uploadAttachment(created.id, image)
        } catch (uploadError) {
          navigate(`/requests/${created.id}`, {
            replace: true,
            state: {
              created: true,
              uploadError: getApiError(uploadError, 'The request was created, but the image upload failed.'),
            },
          })
          return
        }
      }
      navigate(`/requests/${created.id}`, { replace: true, state: { created: true } })
    } catch (err) {
      setFieldErrors(getFieldErrors(err))
      setError(getApiError(err, 'Unable to create the request.'))
    } finally {
      setSubmitting(false)
    }
  }

  const fieldError = (field) =>
    fieldErrors[field] ? <p className="mt-1 text-xs text-red-600">{fieldErrors[field]}</p> : null

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <Link to="/requests" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
          ← Back to my requests
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">New Request</h1>
        <p className="mt-1 text-sm text-slate-600">
          Describe the issue and we will route it to the right team.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        noValidate
      >
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-700">
            Title
          </label>
          <input
            id="title"
            type="text"
            value={form.title}
            onChange={updateField('title')}
            maxLength={150}
            className={inputClass}
            placeholder="Projector not working in Lab 2"
          />
          {fieldError('title')}
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="description"
            rows={5}
            value={form.description}
            onChange={updateField('description')}
            maxLength={2000}
            className={inputClass}
            placeholder="No display after power on..."
          />
          {fieldError('description')}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="categoryId" className="block text-sm font-medium text-slate-700">
              Category
            </label>
            <select
              id="categoryId"
              value={form.categoryId}
              onChange={updateField('categoryId')}
              disabled={categoriesLoading}
              className={inputClass}
            >
              <option value="">{categoriesLoading ? 'Loading...' : 'Select a category'}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name} ({category.departmentName})
                </option>
              ))}
            </select>
            {categoriesError && <p className="mt-1 text-xs text-red-600">{categoriesError}</p>}
            {fieldError('categoryId')}
          </div>

          <div>
            <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
              Priority
            </label>
            <select id="priority" value={form.priority} onChange={updateField('priority')} className={inputClass}>
              {PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority.charAt(0) + priority.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
            {fieldError('priority')}
          </div>
        </div>

        <div>
          <label htmlFor="location" className="block text-sm font-medium text-slate-700">
            Location
          </label>
          <input
            id="location"
            type="text"
            value={form.location}
            onChange={updateField('location')}
            maxLength={150}
            className={inputClass}
            placeholder="Computer Lab 2"
          />
          {fieldError('location')}
        </div>

        <div>
          <label htmlFor="image" className="block text-sm font-medium text-slate-700">
            Photo <span className="font-normal text-slate-500">(optional, JPG or PNG up to 5 MB)</span>
          </label>
          <input
            id="image"
            type="file"
            accept="image/jpeg,image/png"
            onChange={handleImageChange}
            className="mt-1 block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-sm text-slate-700 file:mr-3 file:border-0 file:bg-indigo-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          />
          {imageError && <p className="mt-1 text-xs text-red-600">{imageError}</p>}
          {imagePreview && (
            <div className="mt-3 flex items-start gap-3 rounded-lg border border-slate-200 p-3">
              <img
                src={imagePreview}
                alt="Selected upload preview"
                className="h-24 w-24 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium text-slate-800">{image?.name}</p>
                <p className="text-xs text-slate-500">
                  {image ? `${Math.ceil(image.size / 1024)} KB` : ''}
                </p>
                <button
                  type="button"
                  onClick={removeImage}
                  className="mt-2 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  Remove image
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/requests"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Submitting...' : 'Submit Request'}
          </button>
        </div>
      </form>
    </div>
  )
}
