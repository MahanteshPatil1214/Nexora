import { useEffect, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  FormControl,
  FormHelperText,
  InputLabel,
  Link as MuiLink,
  MenuItem,
  Paper,
  Select,
  TextField,
  Typography,
} from '@mui/material'
import ArrowBackOutlinedIcon from '@mui/icons-material/ArrowBackOutlined'
import CloudUploadOutlinedIcon from '@mui/icons-material/CloudUploadOutlined'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { Link, useNavigate } from 'react-router-dom'
import { listCategories } from '../api/categories.js'
import { getApiError, getFieldErrors } from '../api/errors.js'
import { createRequest, findDuplicateRequests, uploadAttachment } from '../api/requests.js'
import PageHeader from '../components/PageHeader.jsx'
import { formatLabel } from '../utils/format.js'

const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png']

export default function NewRequestPage() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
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
  const [duplicates, setDuplicates] = useState([])
  const [duplicatesLoading, setDuplicatesLoading] = useState(false)
  const [duplicatesError, setDuplicatesError] = useState('')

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

  useEffect(() => {
    const categoryId = Number(form.categoryId)
    const location = form.location.trim()
    if (!categoryId || !location) {
      setDuplicates([])
      setDuplicatesLoading(false)
      setDuplicatesError('')
      return undefined
    }

    let cancelled = false
    setDuplicates([])
    setDuplicatesError('')
    setDuplicatesLoading(true)
    const timer = setTimeout(() => {
      findDuplicateRequests(categoryId, location)
        .then((data) => {
          if (!cancelled) setDuplicates(data)
        })
        .catch((err) => {
          if (!cancelled) {
            setDuplicates([])
            setDuplicatesError(getApiError(err, 'Unable to check for similar requests.'))
          }
        })
        .finally(() => {
          if (!cancelled) setDuplicatesLoading(false)
        })
    }, 450)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [form.categoryId, form.location])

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
    if (fileInputRef.current) fileInputRef.current.value = ''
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

  const categoryHelper = fieldErrors.categoryId || categoriesError || ''

  return (
    <Box sx={{ maxWidth: 760 }}>
      <MuiLink
        component={Link}
        to="/requests"
        underline="hover"
        variant="body2"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
          mb: 1.5,
          color: 'text.secondary',
          fontWeight: 500,
        }}
      >
        <ArrowBackOutlinedIcon sx={{ fontSize: 16 }} />
        Back to my requests
      </MuiLink>

      <PageHeader
        eyebrow="Student desk"
        title="New Request"
        description="Describe the issue and we will route it to the right team."
      />

      <Paper
        component="form"
        onSubmit={handleSubmit}
        variant="outlined"
        noValidate
        sx={{ p: { xs: 2.5, sm: 3.5 }, display: 'grid', gap: 2.5 }}
      >
        {error && <Alert severity="error">{error}</Alert>}

        <TextField
          id="title"
          label="Title"
          value={form.title}
          onChange={updateField('title')}
          slotProps={{ htmlInput: { maxLength: 150 } }}
          placeholder="Projector not working in Lab 2"
          fullWidth
          error={Boolean(fieldErrors.title)}
          helperText={fieldErrors.title}
        />

        <TextField
          id="description"
          label="Description"
          multiline
          rows={5}
          value={form.description}
          onChange={updateField('description')}
          slotProps={{ htmlInput: { maxLength: 2000 } }}
          placeholder="No display after power on..."
          fullWidth
          error={Boolean(fieldErrors.description)}
          helperText={fieldErrors.description}
        />

        <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
          <FormControl fullWidth size="medium" error={Boolean(categoryHelper)} disabled={categoriesLoading}>
            <InputLabel id="categoryId-label">Category</InputLabel>
            <Select
              labelId="categoryId-label"
              id="categoryId"
              label="Category"
              value={form.categoryId}
              onChange={updateField('categoryId')}
            >
              <MenuItem value="">
                <em>{categoriesLoading ? 'Loading...' : 'Select a category'}</em>
              </MenuItem>
              {categories.map((category) => (
                <MenuItem key={category.id} value={String(category.id)}>
                  {category.name} ({category.departmentName})
                </MenuItem>
              ))}
            </Select>
            {categoryHelper && <FormHelperText>{categoryHelper}</FormHelperText>}
          </FormControl>

          <FormControl fullWidth size="medium" error={Boolean(fieldErrors.priority)}>
            <InputLabel id="priority-label">Priority</InputLabel>
            <Select
              labelId="priority-label"
              id="priority"
              label="Priority"
              value={form.priority}
              onChange={updateField('priority')}
            >
              {PRIORITIES.map((priority) => (
                <MenuItem key={priority} value={priority}>
                  {priority.charAt(0) + priority.slice(1).toLowerCase()}
                </MenuItem>
              ))}
            </Select>
            {fieldErrors.priority && <FormHelperText>{fieldErrors.priority}</FormHelperText>}
          </FormControl>
        </Box>

        <Box>
          <TextField
            id="location"
            label="Location"
            value={form.location}
            onChange={updateField('location')}
            slotProps={{ htmlInput: { maxLength: 150 } }}
            placeholder="Computer Lab 2"
            fullWidth
            error={Boolean(fieldErrors.location)}
            helperText={fieldErrors.location}
          />
          {duplicatesLoading && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
              Checking for similar active requests...
            </Typography>
          )}
          {duplicatesError && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.75 }}>
              {duplicatesError}
            </Typography>
          )}
          {duplicates.length > 0 && (
            <Alert severity="warning" sx={{ mt: 1.5, alignItems: 'flex-start' }}>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                Similar active request{duplicates.length === 1 ? '' : 's'} already found
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                {duplicates.length === 1
                  ? 'Another request for this category and location is still open. Check whether it is the same issue before submitting.'
                  : 'Other requests for this category and location are still open. Check whether yours is a duplicate before submitting.'}
              </Typography>
              <Box component="ul" sx={{ m: 0, mt: 1, pl: 2.25, display: 'grid', gap: 0.5 }}>
                {duplicates.map((duplicate) => (
                  <Box component="li" key={duplicate.id}>
                    <Typography variant="body2">
                      <Box component="span" sx={{ fontFamily: '"IBM Plex Mono", monospace', fontWeight: 600 }}>
                        {duplicate.requestNo}
                      </Box>
                      {' — '}
                      {duplicate.title}
                      {' · '}
                      {formatLabel(duplicate.status)}
                    </Typography>
                  </Box>
                ))}
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                You can still submit if this is a different problem.
              </Typography>
            </Alert>
          )}
        </Box>

        <Box>
          <Typography variant="body2" sx={{ fontWeight: 500, color: '#46534E', mb: 1 }}>
            Photo{' '}
            <Box component="span" sx={{ color: 'text.secondary', fontWeight: 400 }}>
              (optional, JPG or PNG up to 5 MB)
            </Box>
          </Typography>
          <Button
            component="label"
            variant="outlined"
            color="inherit"
            startIcon={<CloudUploadOutlinedIcon />}
            sx={{ borderColor: 'divider' }}
          >
            Choose image
            <input
              ref={fileInputRef}
              id="image"
              type="file"
              accept="image/jpeg,image/png"
              onChange={handleImageChange}
              hidden
            />
          </Button>
          {imageError && (
            <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.75 }}>
              {imageError}
            </Typography>
          )}
          {imagePreview && (
            <Box
              sx={{
                mt: 1.5,
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.75,
                p: 1.5,
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: '#FAF8F3',
              }}
            >
              <Box
                component="img"
                src={imagePreview}
                alt="Selected upload preview"
                sx={{ width: 88, height: 88, borderRadius: 1.25, objectFit: 'cover', flexShrink: 0 }}
              />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }} noWrap>
                  {image?.name}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {image ? `${Math.ceil(image.size / 1024)} KB` : ''}
                </Typography>
                <Box>
                  <Button
                    type="button"
                    size="small"
                    color="error"
                    startIcon={<DeleteOutlinedIcon sx={{ fontSize: 16 }} />}
                    onClick={removeImage}
                    sx={{ mt: 0.5, ml: -1 }}
                  >
                    Remove image
                  </Button>
                </Box>
              </Box>
            </Box>
          )}
        </Box>

        <Box
          sx={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: 1.25,
            pt: 1,
            borderTop: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Button component={Link} to="/requests" variant="outlined" color="inherit" sx={{ borderColor: 'divider' }}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={submitting}>
            {submitting ? 'Submitting...' : 'Submit Request'}
          </Button>
        </Box>
      </Paper>
    </Box>
  )
}
