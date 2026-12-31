import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  FormControl,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import AddOutlinedIcon from '@mui/icons-material/AddOutlined'
import { createCategory, listCategories, updateCategory } from '../api/categories.js'
import { listDepartments } from '../api/departments.js'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'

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
    <Box sx={{ maxWidth: 960 }}>
      <PageHeader
        eyebrow="Reference data"
        title="Categories"
        description="Group request types by department. Students choose a category when submitting."
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />
      {flash && (
        <Alert severity="success" role="status" sx={{ mb: 2 }}>
          {flash}
        </Alert>
      )}
      {!loading && departments.length === 0 && (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Create at least one department before adding categories.
        </Alert>
      )}

      <Paper
        component="form"
        onSubmit={handleCreate}
        variant="outlined"
        noValidate
        sx={{
          mb: 3,
          p: 2.5,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 2,
        }}
      >
        <TextField
          id="new-category"
          label="New category"
          size="small"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="e.g. Electrical"
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={{ flex: '1 1 220px' }}
        />
        <FormControl size="small" sx={{ flex: '0 1 240px', minWidth: 200 }}>
          <InputLabel id="new-category-department-label">Department</InputLabel>
          <Select
            labelId="new-category-department-label"
            id="new-category-department"
            label="Department"
            value={newDepartmentId}
            onChange={(event) => setNewDepartmentId(event.target.value)}
          >
            <MenuItem value="">
              <em>Select department</em>
            </MenuItem>
            {departments.map((department) => (
              <MenuItem key={department.id} value={String(department.id)}>
                {department.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        <Button
          type="submit"
          variant="contained"
          startIcon={<AddOutlinedIcon />}
          disabled={creating || departments.length === 0}
          sx={{ height: 40 }}
        >
          {creating ? 'Adding...' : 'Add Category'}
        </Button>
      </Paper>

      {loading ? (
        <LoadingState label="Loading categories..." />
      ) : categories.length === 0 ? (
        <EmptyState
          title="No categories yet"
          description="Add a category and link it to a department using the form above."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small" sx={{ minWidth: 560 }}>
            <TableHead>
              <TableRow>
                <TableCell>Category</TableCell>
                <TableCell>Department</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {categories.map((category) => {
                const isEditing = editingId === category.id
                return (
                  <TableRow key={category.id} hover>
                    <TableCell>
                      {isEditing ? (
                        <TextField
                          size="small"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          slotProps={{
                            htmlInput: {
                              maxLength: 100,
                              'aria-label': `New name for ${category.name}`,
                            },
                          }}
                          autoFocus
                          sx={{ width: '100%', maxWidth: 280 }}
                        />
                      ) : (
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {category.name}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {isEditing ? (
                        <FormControl size="small" sx={{ width: '100%', maxWidth: 280 }}>
                          <Select
                            value={editDepartmentId}
                            onChange={(event) => setEditDepartmentId(event.target.value)}
                            inputProps={{
                              'aria-label': `Department for ${category.name}`,
                            }}
                          >
                            {departments.map((department) => (
                              <MenuItem key={department.id} value={String(department.id)}>
                                {department.name}
                              </MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      ) : (
                        <Typography variant="body2" color="text.secondary">
                          {category.departmentName}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                      {isEditing ? (
                        <Box sx={{ display: 'inline-flex', gap: 1 }}>
                          <Button
                            size="small"
                            color="inherit"
                            variant="outlined"
                            onClick={cancelEdit}
                            disabled={savingId === category.id}
                            sx={{ borderColor: 'divider' }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => handleSave(category)}
                            disabled={savingId === category.id}
                          >
                            {savingId === category.id ? 'Saving...' : 'Save'}
                          </Button>
                        </Box>
                      ) : (
                        <Button
                          size="small"
                          color="inherit"
                          variant="outlined"
                          onClick={() => startEdit(category)}
                          sx={{ borderColor: 'divider' }}
                        >
                          Edit
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  )
}
