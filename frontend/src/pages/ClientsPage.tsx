import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Plus, Users } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { Avatar } from '../components/ui/Avatar'
import { Table } from '../components/ui/Table'
import { SearchBar } from '../components/ui/SearchBar'
import { Modal } from '../components/ui/Modal'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { EmptyState } from '../components/ui/EmptyState'
import { SkeletonLoader } from '../components/ui/SkeletonLoader'
import api from '../utils/api'
import { formatCurrency, formatDate } from '../utils/format'
import type { Client, EntityType } from '../types'

const pageStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 24,
}

const headerStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
}

const titleStyle: React.CSSProperties = {
  fontSize: 34,
  fontWeight: 700,
  letterSpacing: '-0.03em',
  color: 'var(--text-primary)',
  margin: 0,
}

const toolbarStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 12,
}

const searchWrapperStyle: React.CSSProperties = {
  maxWidth: 320,
}

const filterRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
}

const filterBadgeStyle = (isActive: boolean): React.CSSProperties => ({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  height: 32,
  padding: '0 14px',
  borderRadius: 980,
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  border: '1px solid',
  borderColor: isActive ? 'var(--accent, #0071e3)' : 'var(--border, rgba(0,0,0,0.08))',
  backgroundColor: isActive ? 'rgba(0,113,227,0.08)' : 'transparent',
  color: isActive ? 'var(--accent, #0071e3)' : 'var(--text-secondary, #6e6e73)',
  transition: 'all 200ms ease',
  userSelect: 'none',
  letterSpacing: '-0.01em',
})

const paginationStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  paddingTop: 16,
}

const pageButtonStyle = (isActive: boolean): React.CSSProperties => ({
  width: 36,
  height: 36,
  borderRadius: 10,
  border: 'none',
  backgroundColor: isActive ? 'var(--accent, #0071e3)' : 'transparent',
  color: isActive ? '#ffffff' : 'var(--text-secondary, #6e6e73)',
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontFamily: 'inherit',
  transition: 'background-color 200ms ease, color 200ms ease',
})

const formStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
}

const formRowStyle: React.CSSProperties = {
  display: 'grid',
  gridTemplateColumns: '1fr 1fr',
  gap: 12,
}

const formActionsStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 10,
  marginTop: 8,
}

const statusVariantMap: Record<string, 'success' | 'warning' | 'default' | 'destructive'> = {
  active: 'success',
  prospect: 'info' as 'success',
  inactive: 'default',
  archived: 'destructive',
  former: 'warning',
  lead: 'info' as 'success',
}

const entityTypeLabels: Record<EntityType, string> = {
  individual: 'Individual',
  sole_prop: 'Sole Prop',
  partnership: 'Partnership',
  s_corp: 'S Corp',
  c_corp: 'C Corp',
  llc: 'LLC',
  trust: 'Trust',
  estate: 'Estate',
  nonprofit: 'Nonprofit',
}

const entityTypeFilters: { value: EntityType | 'all'; label: string }[] = [
  { value: 'all', label: 'All Types' },
  { value: 'individual', label: 'Individual' },
  { value: 'llc', label: 'LLC' },
  { value: 's_corp', label: 'S Corp' },
  { value: 'c_corp', label: 'C Corp' },
  { value: 'trust', label: 'Trust' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'sole_prop', label: 'Sole Prop' },
  { value: 'estate', label: 'Estate' },
  { value: 'nonprofit', label: 'Nonprofit' },
]

const entityTypeOptions = Object.entries(entityTypeLabels).map(([value, label]) => ({
  value,
  label,
}))

const PAGE_SIZE = 10

interface PaginatedResponse {
  items: Client[]
  total: number
  page: number
  page_size: number
}

export default function ClientsPage() {
  const navigate = useNavigate()
  const [clients, setClients] = useState<Client[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [entityFilter, setEntityFilter] = useState<EntityType | 'all'>('all')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  // Form state
  const [formFirstName, setFormFirstName] = useState('')
  const [formLastName, setFormLastName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPhone, setFormPhone] = useState('')
  const [formCompany, setFormCompany] = useState('')
  const [formEntityType, setFormEntityType] = useState<string>('individual')

  const fetchClients = useCallback(async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = {
        page,
        page_size: PAGE_SIZE,
      }
      if (search) params.search = search
      if (entityFilter !== 'all') params.entity_type = entityFilter

      const res = await api.get<PaginatedResponse | Client[]>('/clients', { params })

      // Handle both paginated and array responses
      if (Array.isArray(res.data)) {
        const filtered = entityFilter !== 'all'
          ? res.data.filter((c) => c.entity_type === entityFilter)
          : res.data
        const searched = search
          ? filtered.filter((c) =>
              `${c.first_name} ${c.last_name} ${c.company_name || ''}`
                .toLowerCase()
                .includes(search.toLowerCase())
            )
          : filtered
        setTotal(searched.length)
        setClients(searched.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE))
      } else {
        setClients(res.data.items)
        setTotal(res.data.total)
      }
    } catch {
      setClients([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }, [page, search, entityFilter])

  useEffect(() => {
    fetchClients()
  }, [fetchClients])

  // Reset to page 1 when search or filter changes
  useEffect(() => {
    setPage(1)
  }, [search, entityFilter])

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const handleCreateClient = async () => {
    setSaving(true)
    try {
      await api.post('/clients', {
        first_name: formFirstName,
        last_name: formLastName,
        email: formEmail || undefined,
        phone: formPhone || undefined,
        company_name: formCompany || undefined,
        entity_type: formEntityType,
      })
      setModalOpen(false)
      resetForm()
      fetchClients()
    } catch {
      // Error handling — modal stays open
    } finally {
      setSaving(false)
    }
  }

  const resetForm = () => {
    setFormFirstName('')
    setFormLastName('')
    setFormEmail('')
    setFormPhone('')
    setFormCompany('')
    setFormEntityType('individual')
  }

  const columns: {
    key: string
    label: string
    sortable?: boolean
    render?: (value: unknown, row: Record<string, unknown>) => React.ReactNode
  }[] = [
    {
      key: 'first_name',
      label: 'Name',
      sortable: true,
      render: (_: unknown, row: Record<string, unknown>) => {
        const r = row as unknown as Client
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Avatar name={`${r.first_name} ${r.last_name}`} size="xs" />
            <span style={{ fontWeight: 500 }}>
              {r.first_name} {r.last_name}
            </span>
          </div>
        )
      },
    },
    {
      key: 'company_name',
      label: 'Company',
      render: (val: unknown) => (
        <span style={{ color: val ? 'var(--text-primary)' : 'var(--text-tertiary, #86868b)' }}>
          {(val as string) || '\u2014'}
        </span>
      ),
    },
    {
      key: 'entity_type',
      label: 'Type',
      render: (val: unknown) => (
        <Badge variant="info">
          {entityTypeLabels[(val as EntityType)] || (val as string)}
        </Badge>
      ),
    },
    {
      key: 'total_aum',
      label: 'AUM',
      sortable: true,
      render: (val: unknown) => (
        <span style={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
          {val ? formatCurrency(val as number) : '\u2014'}
        </span>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val: unknown) => {
        const status = val as string
        const variant = statusVariantMap[status] || 'default'
        return (
          <Badge variant={variant}>
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </Badge>
        )
      },
    },
    {
      key: 'created_at',
      label: 'Created',
      render: (val: unknown) => (
        <span style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
          {formatDate(val as string)}
        </span>
      ),
    },
  ]

  return (
    <div style={pageStyle}>
      {/* Header */}
      <div style={headerStyle}>
        <h1 style={titleStyle}>Clients</h1>
        <Button variant="primary" size="md" onClick={() => setModalOpen(true)}>
          <Plus size={18} strokeWidth={2} />
          Add Client
        </Button>
      </div>

      {/* Toolbar */}
      <div style={toolbarStyle}>
        <div style={searchWrapperStyle}>
          <SearchBar
            value={search}
            onChange={setSearch}
            placeholder="Search clients..."
          />
        </div>
      </div>

      {/* Entity Type Filters */}
      <div style={filterRowStyle}>
        {entityTypeFilters.map((f) => (
          <motion.button
            key={f.value}
            type="button"
            style={filterBadgeStyle(entityFilter === f.value)}
            onClick={() => setEntityFilter(f.value)}
            whileTap={{ scale: 0.96 }}
          >
            {f.label}
          </motion.button>
        ))}
      </div>

      {/* Table */}
      <Card>
        {loading ? (
          <SkeletonLoader variant="table" count={6} />
        ) : clients.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No clients found"
            description={
              search || entityFilter !== 'all'
                ? 'Try adjusting your search or filters.'
                : 'Get started by adding your first client.'
            }
            actionLabel={!search && entityFilter === 'all' ? 'Add Client' : undefined}
            onAction={!search && entityFilter === 'all' ? () => setModalOpen(true) : undefined}
          />
        ) : (
          <>
            <div
              style={{ cursor: 'pointer' }}
              onClick={(e) => {
                const row = (e.target as HTMLElement).closest('tr')
                if (!row || row.parentElement?.tagName === 'THEAD') return
                const idx = Array.from(row.parentElement?.children || []).indexOf(row)
                if (idx >= 0 && clients[idx]) {
                  navigate(`/clients/${clients[idx].id}`)
                }
              }}
            >
              <Table
                columns={columns}
                data={clients as unknown as Record<string, unknown>[]}
              />
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={paginationStyle}>
                <button
                  style={{
                    ...pageButtonStyle(false),
                    opacity: page <= 1 ? 0.4 : 1,
                    pointerEvents: page <= 1 ? 'none' : 'auto',
                  }}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  &lsaquo;
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    style={pageButtonStyle(p === page)}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                ))}
                <button
                  style={{
                    ...pageButtonStyle(false),
                    opacity: page >= totalPages ? 0.4 : 1,
                    pointerEvents: page >= totalPages ? 'none' : 'auto',
                  }}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  &rsaquo;
                </button>
              </div>
            )}
          </>
        )}
      </Card>

      {/* Add Client Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => { setModalOpen(false); resetForm() }}
        title="Add New Client"
        size="lg"
      >
        <div style={formStyle}>
          <div style={formRowStyle}>
            <Input
              label="First Name"
              value={formFirstName}
              onChange={setFormFirstName}
              placeholder="John"
            />
            <Input
              label="Last Name"
              value={formLastName}
              onChange={setFormLastName}
              placeholder="Smith"
            />
          </div>
          <div style={formRowStyle}>
            <Input
              label="Email"
              value={formEmail}
              onChange={setFormEmail}
              placeholder="john@example.com"
              type="email"
            />
            <Input
              label="Phone"
              value={formPhone}
              onChange={setFormPhone}
              placeholder="(555) 123-4567"
              type="tel"
            />
          </div>
          <Input
            label="Company Name"
            value={formCompany}
            onChange={setFormCompany}
            placeholder="Optional"
          />
          <Select
            label="Entity Type"
            options={entityTypeOptions}
            value={formEntityType}
            onChange={setFormEntityType}
          />
          <div style={formActionsStyle}>
            <Button
              variant="secondary"
              size="md"
              onClick={() => { setModalOpen(false); resetForm() }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="md"
              onClick={handleCreateClient}
              loading={saving}
              disabled={!formFirstName.trim() || !formLastName.trim()}
            >
              Create Client
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
