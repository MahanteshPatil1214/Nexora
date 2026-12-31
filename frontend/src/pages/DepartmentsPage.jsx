import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Paper,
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
import { createDepartment, listDepartments, updateDepartment } from '../api/departments.js'
import { getApiError } from '../api/errors.js'
import ErrorAlert from '../components/ErrorAlert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { EmptyState, LoadingState } from '../components/StateViews.jsx'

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
    <Box sx={{ maxWidth: 820 }}>
      <PageHeader
        eyebrow="Reference data"
        title="Departments"
        description="Organise categories under departments."
      />

      <ErrorAlert message={error} sx={{ mb: 2 }} />
      {flash && (
        <Alert severity="success" role="status" sx={{ mb: 2 }}>
          {flash}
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
          id="new-department"
          label="New department"
          size="small"
          value={newName}
          onChange={(event) => setNewName(event.target.value)}
          placeholder="e.g. Information Technology"
          slotProps={{ htmlInput: { maxLength: 100 } }}
          sx={{ flex: '1 1 260px' }}
        />
        <Button
          type="submit"
          variant="contained"
          startIcon={<AddOutlinedIcon />}
          disabled={creating}
          sx={{ height: 40 }}
        >
          {creating ? 'Adding...' : 'Add Department'}
        </Button>
      </Paper>

      {loading ? (
        <LoadingState label="Loading departments..." />
      ) : departments.length === 0 ? (
        <EmptyState
          title="No departments yet"
          description="Add the first department using the form above."
        />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Department</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {departments.map((department) => {
                const isEditing = editingId === department.id
                return (
                  <TableRow key={department.id} hover>
                    <TableCell>
                      {isEditing ? (
                        <TextField
                          size="small"
                          value={editName}
                          onChange={(event) => setEditName(event.target.value)}
                          slotProps={{
                            htmlInput: {
                              maxLength: 100,
                              'aria-label': `New name for ${department.name}`,
                            },
                          }}
                          autoFocus
                          sx={{ width: '100%', maxWidth: 380 }}
                        />
                      ) : (
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {department.name}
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
                            disabled={savingId === department.id}
                            sx={{ borderColor: 'divider' }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            onClick={() => handleSave(department)}
                            disabled={savingId === department.id}
                          >
                            {savingId === department.id ? 'Saving...' : 'Save'}
                          </Button>
                        </Box>
                      ) : (
                        <Button
                          size="small"
                          color="inherit"
                          variant="outlined"
                          onClick={() => startEdit(department)}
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
