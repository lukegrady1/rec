import { useState } from 'react'
import { Plus, Edit, Trash2, Eye, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { AdminLayout } from '@/components/AdminLayout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ProgramFormDialog } from './ProgramFormDialog'
import { usePrograms, useDeleteProgram } from './api'
import { formatCurrency, formatDate } from '@/lib/utils'
import type { Program } from '@/lib/types'

export function AdminProgramsPage() {
  const orgSlug = 'demo-org' // TODO: Get from context
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [editingProgram, setEditingProgram] = useState<Program | null>(null)
  const [deletingProgramId, setDeletingProgramId] = useState<string | null>(null)

  const { data, isLoading, refetch } = usePrograms(orgSlug, { active: undefined })
  const { mutate: deleteProgram, isPending: isDeleting } = useDeleteProgram(orgSlug)

  const programs = data?.data || []

  const handleDelete = (programId: string) => {
    if (confirm('Are you sure you want to delete this program? This cannot be undone if there are active registrations.')) {
      deleteProgram(programId, {
        onSuccess: () => {
          refetch()
          setDeletingProgramId(null)
        },
        onError: (error: any) => {
          const message = error?.response?.data?.message || 'Failed to delete program'
          alert(message)
        },
      })
    }
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Programs
            </h1>
            <p className="text-neutral-600 mt-1 dark:text-neutral-400">Create and manage recreation programs</p>
          </div>
          <Button
              onClick={() => setIsCreateDialogOpen(true)}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md hover:shadow-lg transition-all"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Program
            </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Programs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
                {programs.length}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-white hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-emerald-100 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Active Programs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold">
                {programs.filter((p) => p.active).length}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/60 backdrop-blur-sm hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-500 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Inactive Programs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold text-gray-400">
                {programs.filter((p) => !p.active).length}
              </p>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm hover:shadow-xl transition-shadow">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium text-gray-600 flex items-center gap-2">
                <Users className="h-4 w-4" />
                Total Capacity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-4xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                {programs.reduce((sum, p) => sum + (p.capacity || 0), 0)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Programs List */}
        {isLoading ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="text-center py-16">
              <div className="inline-block h-12 w-12 animate-spin rounded-full border-4 border-solid border-blue-600 border-r-transparent"></div>
              <p className="mt-4 text-gray-600 font-medium">Loading programs...</p>
            </CardContent>
          </Card>
        ) : programs.length === 0 ? (
          <Card className="border-0 shadow-lg bg-white/80 backdrop-blur-sm">
            <CardContent className="text-center py-16">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 mb-6">
                <Users className="h-10 w-10 text-blue-600" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No programs yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by creating your first recreation program. You can add activities, sports, classes, and more.
              </p>
              <Button
                onClick={() => setIsCreateDialogOpen(true)}
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-md"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Your First Program
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {programs.map((program) => (
              <Card key={program.id} className="border-0 shadow-md hover:shadow-xl transition-all bg-white/80 backdrop-blur-sm group">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                          {program.title}
                        </h3>
                        <div className="flex gap-2 flex-wrap">
                          {program.season && (
                            <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-0">
                              {program.season}
                            </Badge>
                          )}
                          {program.sport_type && (
                            <Badge variant="outline" className="border-indigo-200 text-indigo-700">
                              {program.sport_type}
                            </Badge>
                          )}
                          {program.active ? (
                            <Badge variant="success" className="bg-emerald-100 text-emerald-700 border-0">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="destructive" className="bg-red-100 text-red-700 border-0">
                              Inactive
                            </Badge>
                          )}
                        </div>
                      </div>

                      {program.description && (
                        <p className="text-gray-600 mb-4 line-clamp-2 leading-relaxed">{program.description}</p>
                      )}

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm bg-gradient-to-r from-gray-50 to-blue-50 p-4 rounded-lg">
                        {(program.min_age || program.max_age) && (
                          <div>
                            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Ages</p>
                            <p className="font-semibold text-gray-900">
                              {program.min_age || '?'} - {program.max_age || '?'} years
                            </p>
                          </div>
                        )}

                        {program.capacity && (
                          <div>
                            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Capacity</p>
                            <p className="font-semibold text-gray-900">{program.capacity} spots</p>
                          </div>
                        )}

                        <div>
                          <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Price</p>
                          <p className="font-semibold text-emerald-600">{formatCurrency(program.price_cents)}</p>
                        </div>

                        {program.start_date && (
                          <div>
                            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">Starts</p>
                            <p className="font-semibold text-gray-900">{formatDate(program.start_date)}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2 ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        asChild
                        className="hover:bg-blue-50 hover:border-blue-300 hover:text-blue-600 transition-colors"
                      >
                        <Link to={`/${orgSlug}/programs/${program.id}`}>
                          <Eye className="h-4 w-4" />
                        </Link>
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditingProgram(program)}
                        className="hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 transition-colors"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(program.id)}
                        disabled={isDeleting && deletingProgramId === program.id}
                        className="hover:bg-red-50 hover:border-red-300 transition-colors"
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Dialog */}
        <ProgramFormDialog
          open={isCreateDialogOpen}
          onClose={() => setIsCreateDialogOpen(false)}
          orgSlug={orgSlug}
          onSuccess={() => refetch()}
        />

        {/* Edit Dialog */}
        {editingProgram && (
          <ProgramFormDialog
            open={!!editingProgram}
            onClose={() => setEditingProgram(null)}
            orgSlug={orgSlug}
            program={editingProgram}
            onSuccess={() => refetch()}
          />
        )}
      </div>
    </AdminLayout>
  )
}
