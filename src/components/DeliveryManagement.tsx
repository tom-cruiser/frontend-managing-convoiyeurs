import { useState, useEffect, useMemo } from 'react';
import { Package, Plus, Edit2, Trash2, MapPin, User, Calendar, Search, Filter, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Delivery, Conveyor } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function DeliveryManagement() {
  const { user } = useAuth();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [convoyors, setConvoyors] = useState<Conveyor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // États pour la recherche et le filtrage
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [conveyorFilter, setConveyorFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  type FormData = {
    conveyor_id: string;
    pickup_address: string;
    delivery_address: string;
    customer_name: string;
    customer_phone: string;
    package_description: string;
    status: Delivery['status'];
    priority: 'low' | 'medium' | 'high' | 'urgent';
    scheduled_date: string;
    notes: string;
  };

  const [formData, setFormData] = useState<FormData>({
    conveyor_id: '',
    pickup_address: '',
    delivery_address: '',
    customer_name: '',
    customer_phone: '',
    package_description: '',
    status: 'pending',
    priority: 'medium',
    scheduled_date: new Date().toISOString().slice(0, 16),
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deliveriesResult, convoyorsResult] = await Promise.all([
        supabase.from('deliveries').select('*').order('created_at', { ascending: false }),
        supabase.from('convoyeurs').select('*').order('name')
      ]);

      if (deliveriesResult.data) setDeliveries(deliveriesResult.data);
      if (convoyorsResult.data) setConvoyors(convoyorsResult.data);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  // Filtrer les livraisons selon les critères de recherche et filtres
  const filteredDeliveries = useMemo(() => {
    return deliveries.filter(delivery => {
      // Filtre par terme de recherche
      const matchesSearch = searchTerm === '' || 
        delivery.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        delivery.customer_phone.includes(searchTerm) ||
        delivery.pickup_address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        delivery.delivery_address.toLowerCase().includes(searchTerm.toLowerCase()) ||
        delivery.package_description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        delivery.notes?.toLowerCase().includes(searchTerm.toLowerCase());

      // Filtre par statut
      const matchesStatus = statusFilter === 'all' || delivery.status === statusFilter;
      
      // Filtre par priorité
      const matchesPriority = priorityFilter === 'all' || delivery.priority === priorityFilter;
      
      // Filtre par convoyeur
      const matchesConveyor = conveyorFilter === 'all' || delivery.conveyor_id === conveyorFilter;

      return matchesSearch && matchesStatus && matchesPriority && matchesConveyor;
    });
  }, [deliveries, searchTerm, statusFilter, priorityFilter, conveyorFilter]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dataToSave = {
        ...formData,
        conveyor_id: formData.conveyor_id || null,
        created_by: user?.id,
      };

      if (editingId) {
        const { error } = await supabase
          .from('deliveries')
          .update({ ...dataToSave, updated_at: new Date().toISOString() })
          .eq('id', editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('deliveries').insert([dataToSave]);
        if (error) throw error;
      }
      resetForm();
      loadData();
    } catch (error) {
      console.error('Error saving delivery:', error);
    }
  };

  const handleEdit = (delivery: Delivery) => {
    setFormData({
      conveyor_id: delivery.conveyor_id || '',
      pickup_address: delivery.pickup_address,
      delivery_address: delivery.delivery_address,
      customer_name: delivery.customer_name,
      customer_phone: delivery.customer_phone,
      package_description: delivery.package_description,
      status: delivery.status,
      priority: delivery.priority,
      scheduled_date: new Date(delivery.scheduled_date).toISOString().slice(0, 16),
      notes: delivery.notes,
    });
    setEditingId(delivery.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette livraison ?')) return;
    try {
      const { error } = await supabase.from('deliveries').delete().eq('id', id);
      if (error) throw error;
      loadData();
    } catch (error) {
      console.error('Error deleting delivery:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      conveyor_id: '',
      pickup_address: '',
      delivery_address: '',
      customer_name: '',
      customer_phone: '',
      package_description: '',
      status: 'pending',
      priority: 'medium',
      scheduled_date: new Date().toISOString().slice(0, 16),
      notes: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  // Réinitialiser tous les filtres
  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setPriorityFilter('all');
    setConveyorFilter('all');
  };

  const getStatusColor = (status: string) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_transit: 'bg-emerald-100 text-emerald-800', // Changé de blue à emerald
      delivered: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status as keyof typeof colors];
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      pending: 'En attente',
      in_transit: 'En transit',
      delivered: 'Livrée',
      cancelled: 'Annulée',
    };
    return labels[status as keyof typeof labels];
  };

  const getPriorityColor = (priority: string) => {
    const colors = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-emerald-100 text-emerald-800', // Changé de blue à emerald
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800',
    };
    return colors[priority as keyof typeof colors];
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      urgent: 'Urgente',
    };
    return labels[priority as keyof typeof labels];
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600"></div> {/* Changé de blue à emerald */}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Package className="w-7 h-7 text-emerald-600" /> {/* Changé de blue à emerald */}
          Gestion des Livraisons
        </h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors" // Changé de blue à emerald
        >
          <Plus size={20} />
          Nouvelle Livraison
        </button>
      </div>

      {/* Barre de recherche et filtres */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Rechercher par client, téléphone, adresse..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
            />
          </div>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Filter size={18} />
              Filtres
              {showFilters && <X size={16} className="ml-1" />}
            </button>
            
            {(searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || conveyorFilter !== 'all') && (
              <button
                onClick={resetFilters}
                className="px-4 py-2 text-sm text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 rounded-lg transition-colors" // Changé de gray à emerald
              >
                Réinitialiser
              </button>
            )}
          </div>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Statut
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
              >
                <option value="all">Tous les statuts</option>
                <option value="pending">En attente</option>
                <option value="in_transit">En transit</option>
                <option value="delivered">Livrée</option>
                <option value="cancelled">Annulée</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priorité
              </label>
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
              >
                <option value="all">Toutes les priorités</option>
                <option value="low">Basse</option>
                <option value="medium">Moyenne</option>
                <option value="high">Haute</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Convoyeur
              </label>
              <select
                value={conveyorFilter}
                onChange={(e) => setConveyorFilter(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
              >
                <option value="all">Tous les convoyeurs</option>
                <option value="">Non assigné</option>
                {convoyors.map((conveyor) => (
                  <option key={conveyor.id} value={conveyor.id}>
                    {conveyor.name} - {conveyor.vehicle_type}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        
        {/* Résumé des résultats */}
        <div className="mt-3 text-sm text-gray-600">
          {filteredDeliveries.length === deliveries.length ? (
            <span>{deliveries.length} livraison(s) au total</span>
          ) : (
            <span>{filteredDeliveries.length} résultat(s) sur {deliveries.length}</span>
          )}
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-semibold mb-4">
            {editingId ? 'Modifier la Livraison' : 'Nouvelle Livraison'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom du client
                </label>
                <input
                  type="text"
                  value={formData.customer_name}
                  onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Téléphone du client
                </label>
                <input
                  type="tel"
                  value={formData.customer_phone}
                  onChange={(e) => setFormData({ ...formData, customer_phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adresse d'enlèvement
                </label>
                <input
                  type="text"
                  value={formData.pickup_address}
                  onChange={(e) => setFormData({ ...formData, pickup_address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Adresse de livraison
                </label>
                <input
                  type="text"
                  value={formData.delivery_address}
                  onChange={(e) => setFormData({ ...formData, delivery_address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Convoyeur assigné
                </label>
                <select
                  value={formData.conveyor_id}
                  onChange={(e) => setFormData({ ...formData, conveyor_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                >
                  <option value="">Non assigné</option>
                  {convoyors.map((conveyor) => (
                    <option key={conveyor.id} value={conveyor.id}>
                      {conveyor.name} - {conveyor.vehicle_type}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date prévue
                </label>
                <input
                  type="datetime-local"
                  value={formData.scheduled_date}
                  onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priorité
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                >
                  <option value="low">Basse</option>
                  <option value="medium">Moyenne</option>
                  <option value="high">Haute</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  required
                >
                  <option value="pending">En attente</option>
                  <option value="in_transit">En transit</option>
                  <option value="delivered">Livrée</option>
                  <option value="cancelled">Annulée</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description du colis
                </label>
                <input
                  type="text"
                  value={formData.package_description}
                  onChange={(e) => setFormData({ ...formData, package_description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  placeholder="Ex: Documents, Colis fragile..."
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent" // Changé de blue à emerald
                  rows={3}
                  placeholder="Notes supplémentaires..."
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition-colors" // Changé de blue à emerald
              >
                {editingId ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trajets
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Convoyeur
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priorité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDeliveries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    <div className="flex flex-col items-center justify-center">
                      <Package className="w-12 h-12 text-gray-300 mb-3" />
                      <p className="text-gray-500 font-medium">
                        {searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || conveyorFilter !== 'all' 
                          ? 'Aucune livraison ne correspond à vos critères de recherche'
                          : 'Aucune livraison pour le moment'}
                      </p>
                      {(searchTerm || statusFilter !== 'all' || priorityFilter !== 'all' || conveyorFilter !== 'all') && (
                        <button
                          onClick={resetFilters}
                          className="mt-2 text-emerald-600 hover:text-emerald-800 text-sm" // Changé de blue à emerald
                        >
                          Réinitialiser les filtres
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDeliveries.map((delivery) => {
                  const conveyor = convoyors.find(c => c.id === delivery.conveyor_id);
                  return (
                    <tr key={delivery.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <User size={16} className="text-gray-400" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">{delivery.customer_name}</div>
                            <div className="text-sm text-gray-500">{delivery.customer_phone}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm">
                          <div className="flex items-start gap-2 mb-1">
                            <MapPin size={14} className="text-green-600 mt-0.5" />
                            <span className="text-gray-900">{delivery.pickup_address}</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <MapPin size={14} className="text-red-600 mt-0.5" />
                            <span className="text-gray-900">{delivery.delivery_address}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {conveyor ? conveyor.name : 'Non assigné'}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar size={14} />
                          {new Date(delivery.scheduled_date).toLocaleDateString('fr-FR')}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(delivery.priority)}`}>
                          {getPriorityLabel(delivery.priority)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(delivery.status)}`}>
                          {getStatusLabel(delivery.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(delivery)}
                            className="text-emerald-600 hover:text-emerald-800 p-1 hover:bg-emerald-50 rounded" // Changé de blue à emerald
                            title="Modifier"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => handleDelete(delivery.id)}
                            className="text-red-600 hover:text-red-800 p-1 hover:bg-red-50 rounded"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}