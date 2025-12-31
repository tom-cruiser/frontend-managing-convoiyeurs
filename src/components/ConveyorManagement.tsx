import { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Truck, Plus, Edit2, Trash2, Star, MapPin, Phone, 
  Search, Filter, X, RefreshCw, Download, MoreVertical,
  CheckCircle, Clock, AlertCircle, Calendar, ChevronDown,
  Bell, BellOff, Check, Eye, EyeOff, Mail, MessageSquare,
  AlertTriangle, Info, XCircle, ExternalLink
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Conveyor } from '../lib/supabase';

// Types pour les alertes et notifications
type AlertType = 'success' | 'error' | 'warning' | 'info';
type NotificationType = 'info' | 'warning' | 'success' | 'error';

interface Alert {
  id: string;
  message: string;
  type: AlertType;
  timestamp: Date;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: NotificationType;
  read: boolean;
  timestamp: Date;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function ConveyorManagement() {
  const [convoyors, setConvoyors] = useState<Conveyor[]>([]);
  const [filteredConvoyors, setFilteredConvoyors] = useState<Conveyor[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // États pour la recherche et filtres
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [vehicleFilter, setVehicleFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('newest');
  const [showStatusDropdown, setShowStatusDropdown] = useState(false);
  const [showVehicleDropdown, setShowVehicleDropdown] = useState(false);
  
  // États pour les alertes et notifications
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: '1',
      title: 'Bienvenue dans la gestion des convoyeurs',
      message: 'Vous pouvez maintenant gérer vos convoyeurs efficacement',
      type: 'info',
      read: false,
      timestamp: new Date(),
      action: {
        label: 'Voir le guide',
        onClick: () => window.open('/guide', '_blank')
      }
    }
  ]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationSound, setNotificationSound] = useState(true);
  
  // Référence pour le son de notification
  const notificationAudio = useRef<HTMLAudioElement | null>(null);
  
  const [formData, setFormData] = useState<{
    name: string;
    phone: string;
    vehicle_type: string;
    vehicle_plate: string;
    status: 'available' | 'busy' | 'offline';
    current_location: string;
    rating: number;
  }>({
    name: '',
    phone: '',
    vehicle_type: '',
    vehicle_plate: '',
    status: 'available',
    current_location: '',
    rating: 5,
  });

  // Initialiser l'audio
  useEffect(() => {
    notificationAudio.current = new Audio('/notification.mp3');
    notificationAudio.current.volume = 0.5;
    
    // Charger les notifications depuis le localStorage
    const savedNotifications = localStorage.getItem('convoyor_notifications');
    if (savedNotifications) {
      const parsed = JSON.parse(savedNotifications);
      setNotifications(parsed.map((n: any) => ({
        ...n,
        timestamp: new Date(n.timestamp)
      })));
    }
    
    // S'abonner aux changements en temps réel
    const channel = supabase
      .channel('convoyors-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'convoyeurs' },
        (payload) => {
          const eventType = payload.eventType;
          const newData = payload.new as { id?: string; name?: string; [key: string]: any };
          
          if (eventType === 'INSERT') {
            const action = newData?.id ? {
              label: 'Voir',
              onClick: () => { if (newData.id) scrollToConveyor(newData.id); }
            } : undefined;

            addNotification({
              title: 'Nouveau convoyeur ajouté',
              message: `${newData?.name} a été ajouté à la base de données`,
              type: 'success',
              action
            });
          } else if (eventType === 'UPDATE') {
            const action = newData?.id ? {
              label: 'Voir',
              onClick: () => { if (newData.id) scrollToConveyor(newData.id); }
            } : undefined;

            addNotification({
              title: 'Convoyeur modifié',
              message: `Les informations de ${newData?.name} ont été mises à jour`,
              type: 'info',
              action
            });
          } else if (eventType === 'DELETE') {
            addNotification({
              title: 'Convoyeur supprimé',
              message: `Un convoyeur a été supprimé de la base de données`,
              type: 'warning'
            });
          }
        }
      )
      .subscribe();
    
    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Sauvegarder les notifications dans le localStorage
  useEffect(() => {
    localStorage.setItem('convoyor_notifications', JSON.stringify(notifications));
  }, [notifications]);

  // Extraire les types de véhicules uniques
  const vehicleTypes = useMemo(() => {
    const types = new Set<string>();
    convoyors.forEach(conveyor => {
      if (conveyor.vehicle_type) {
        types.add(conveyor.vehicle_type);
      }
    });
    return Array.from(types).sort();
  }, [convoyors]);

  // Liste des statuts disponibles
  const statusOptions = [
    { value: 'available', label: 'Disponible', icon: CheckCircle, color: 'bg-green-100 text-green-800' },
    { value: 'busy', label: 'Occupé', icon: Clock, color: 'bg-orange-100 text-orange-800' },
    { value: 'offline', label: 'Hors ligne', icon: AlertCircle, color: 'bg-gray-100 text-gray-800' }
  ];

  useEffect(() => {
    loadConvoyors();
  }, []);

  // Filtrer et trier les convoyeurs quand les filtres changent
  useEffect(() => {
    filterAndSortConveyors();
  }, [convoyors, searchTerm, statusFilter, vehicleFilter, sortBy]);

  // Supprimer les alertes automatiquement après 5 secondes
  useEffect(() => {
    if (alerts.length > 0) {
      const timer = setTimeout(() => {
        setAlerts(prev => prev.slice(1));
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [alerts]);

  const loadConvoyors = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('convoyeurs')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConvoyors(data || []);
      addAlert('Liste des convoyeurs chargée avec succès', 'success');
    } catch (error) {
      console.error('Error loading convoyors:', error);
      addAlert('Erreur lors du chargement des convoyeurs', 'error');
    } finally {
      setLoading(false);
    }
  };

  // Fonctions pour les alertes
  const addAlert = (message: string, type: AlertType) => {
    const newAlert: Alert = {
      id: Date.now().toString(),
      message,
      type,
      timestamp: new Date()
    };
    setAlerts(prev => [...prev, newAlert]);
  };

  const removeAlert = (id: string) => {
    setAlerts(prev => prev.filter(alert => alert.id !== id));
  };

  // Fonctions pour les notifications
  const addNotification = (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => {
    const newNotification: Notification = {
      ...notification,
      id: Date.now().toString(),
      timestamp: new Date(),
      read: false
    };
    
    setNotifications(prev => [newNotification, ...prev]);
    
    // Jouer un son si activé
    if (notificationSound && notificationAudio.current) {
      notificationAudio.current.play().catch(console.error);
    }
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllNotificationsAsRead = () => {
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  const deleteNotification = (id: string) => {
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const clearAllNotifications = () => {
    if (confirm('Êtes-vous sûr de vouloir supprimer toutes les notifications ?')) {
      setNotifications([]);
      addAlert('Toutes les notifications ont été supprimées', 'success');
    }
  };

  const toggleNotificationSound = () => {
    setNotificationSound(!notificationSound);
    addAlert(
      `Son des notifications ${!notificationSound ? 'activé' : 'désactivé'}`,
      'info'
    );
  };

  const unreadNotificationsCount = useMemo(() => {
    return notifications.filter(n => !n.read).length;
  }, [notifications]);

  const filterAndSortConveyors = () => {
    let filtered = [...convoyors];

    // Filtre par recherche
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(conveyor =>
        conveyor.name.toLowerCase().includes(term) ||
        conveyor.phone.toLowerCase().includes(term) ||
        conveyor.vehicle_plate.toLowerCase().includes(term) ||
        (conveyor.current_location && conveyor.current_location.toLowerCase().includes(term)) ||
        conveyor.vehicle_type.toLowerCase().includes(term)
      );
    }

    // Filtre par statut
    if (statusFilter !== 'all') {
      filtered = filtered.filter(conveyor => conveyor.status === statusFilter);
    }

    // Filtre par type de véhicule
    if (vehicleFilter !== 'all') {
      filtered = filtered.filter(conveyor => conveyor.vehicle_type === vehicleFilter);
    }

    // Tri
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'status':
          return a.status.localeCompare(b.status);
        case 'rating':
          return (b.rating || 0) - (a.rating || 0);
        case 'newest':
          return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
        case 'oldest':
          return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
        default:
          return 0;
      }
    });

    setFilteredConvoyors(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        const { error } = await supabase
          .from('convoyeurs')
          .update({ ...formData, updated_at: new Date().toISOString() })
          .eq('id', editingId);
        if (error) throw error;
        
        addAlert('Convoyeur modifié avec succès', 'success');
        addNotification({
          title: 'Convoyeur modifié',
          message: `Les informations de ${formData.name} ont été mises à jour`,
          type: 'success',
          action: {
            label: 'Voir',
            onClick: () => loadConvoyors()
          }
        });
      } else {
        const { error } = await supabase.from('convoyeurs').insert([formData]);
        if (error) throw error;
        
        addAlert('Convoyeur créé avec succès', 'success');
        addNotification({
          title: 'Nouveau convoyeur',
          message: `${formData.name} a été ajouté à votre flotte`,
          type: 'success',
          action: {
            label: 'Voir',
            onClick: () => loadConvoyors()
          }
        });
      }
      resetForm();
      loadConvoyors();
    } catch (error: any) {
      console.error('Error saving conveyor:', error);
      addAlert(`Erreur: ${error.message || 'Impossible de sauvegarder le convoyeur'}`, 'error');
    }
  };

  const handleEdit = (conveyor: Conveyor) => {
    setFormData({
      name: conveyor.name,
      phone: conveyor.phone,
      vehicle_type: conveyor.vehicle_type,
      vehicle_plate: conveyor.vehicle_plate,
      status: conveyor.status,
      current_location: conveyor.current_location,
      rating: conveyor.rating,
    });
    setEditingId(conveyor.id);
    setShowForm(true);
    addNotification({
      title: 'Modification en cours',
      message: `Vous modifiez les informations de ${conveyor.name}`,
      type: 'info'
    });
  };

  const handleDelete = async (id: string) => {
    const conveyor = convoyors.find(c => c.id === id);
    if (!conveyor) return;
    
    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${conveyor.name} ? Cette action est irréversible.`)) {
      addAlert('Suppression annulée', 'warning');
      return;
    }
    
    try {
      const { error } = await supabase.from('convoyeurs').delete().eq('id', id);
      if (error) throw error;
      
      addAlert(`${conveyor.name} a été supprimé avec succès`, 'success');
      addNotification({
        title: 'Convoyeur supprimé',
        message: `${conveyor.name} a été retiré de votre flotte`,
        type: 'warning'
      });
      loadConvoyors();
    } catch (error: any) {
      console.error('Error deleting conveyor:', error);
      addAlert(`Erreur: ${error.message || 'Impossible de supprimer le convoyeur'}`, 'error');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      vehicle_type: '',
      vehicle_plate: '',
      status: 'available',
      current_location: '',
      rating: 5,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('all');
    setVehicleFilter('all');
    setSortBy('newest');
    setShowStatusDropdown(false);
    setShowVehicleDropdown(false);
    addAlert('Filtres réinitialisés', 'info');
  };

  const getStatusColor = (status: string) => {
    const colors = {
      available: 'bg-green-100 text-green-800',
      busy: 'bg-orange-100 text-orange-800',
      offline: 'bg-gray-100 text-gray-800',
    };
    return colors[status as keyof typeof colors];
  };

  const getStatusLabel = (status: string) => {
    const labels = {
      available: 'Disponible',
      busy: 'Occupé',
      offline: 'Hors ligne',
    };
    return labels[status as keyof typeof labels];
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'available': return CheckCircle;
      case 'busy': return Clock;
      case 'offline': return AlertCircle;
      default: return Truck;
    }
  };

  const getAlertIcon = (type: AlertType) => {
    switch(type) {
      case 'success': return CheckCircle;
      case 'error': return XCircle;
      case 'warning': return AlertTriangle;
      case 'info': return Info;
      default: return Info;
    }
  };

  const getNotificationIcon = (type: NotificationType) => {
    switch(type) {
      case 'success': return CheckCircle;
      case 'error': return XCircle;
      case 'warning': return AlertTriangle;
      case 'info': return Info;
      default: return Bell;
    }
  };

  const scrollToConveyor = (id: string) => {
    const element = document.getElementById(`conveyor-${id}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.classList.add('ring-2', 'ring-green-500', 'ring-offset-2');
      setTimeout(() => {
        element.classList.remove('ring-2', 'ring-green-500', 'ring-offset-2');
      }, 3000);
    }
    setShowNotifications(false);
  };

  const exportToCSV = () => {
    try {
      const headers = ['Nom', 'Téléphone', 'Type Véhicule', 'Plaque', 'Statut', 'Localisation', 'Note', 'Date création'];
      const csvData = filteredConvoyors.map(c => [
        c.name,
        c.phone,
        c.vehicle_type,
        c.vehicle_plate,
        getStatusLabel(c.status),
        c.current_location || '',
        c.rating?.toString() || '5',
        c.created_at ? new Date(c.created_at).toLocaleDateString() : ''
      ]);
      
      const csv = [headers, ...csvData].map(row => row.join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `convoyeurs_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      
      addAlert('Export CSV réussi', 'success');
      addNotification({
        title: 'Export réussi',
        message: `${filteredConvoyors.length} convoyeurs exportés`,
        type: 'success'
      });
    } catch (error) {
      addAlert('Erreur lors de l\'export CSV', 'error');
    }
  };

  const sendTestNotification = () => {
    addNotification({
      title: 'Notification de test',
      message: 'Ceci est une notification de test pour vérifier le système',
      type: 'info',
      action: {
        label: 'OK',
        onClick: () => addAlert('Notification test confirmée', 'success')
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Système d'alertes en haut à droite */}
      <div className="fixed top-4 right-4 z-50 space-y-2 w-96">
        {alerts.map(alert => {
          const Icon = getAlertIcon(alert.type);
          const alertColors = {
            success: 'bg-green-50 border-green-200 text-green-800',
            error: 'bg-red-50 border-red-200 text-red-800',
            warning: 'bg-orange-50 border-orange-200 text-orange-800',
            info: 'bg-blue-50 border-blue-200 text-blue-800'
          };
          
          return (
            <div
              key={alert.id}
              className={`${alertColors[alert.type]} border rounded-lg shadow-lg p-4 animate-slide-in`}
            >
              <div className="flex items-start gap-3">
                <Icon size={20} className="mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{alert.message}</p>
                  <p className="text-xs opacity-70 mt-1">
                    {alert.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <button
                  onClick={() => removeAlert(alert.id)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bouton de notifications */}
      <div className="fixed top-4 left-4 z-50">
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="bg-white p-3 rounded-full shadow-lg hover:shadow-xl transition-shadow relative"
          >
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-6 w-6 flex items-center justify-center animate-pulse">
                {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
              </span>
            )}
            <Bell size={24} className="text-gray-700" />
          </button>
          
          {/* Dropdown des notifications */}
          {showNotifications && (
            <div className="absolute left-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50">
              <div className="p-4 border-b border-gray-100">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-gray-900">Notifications</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={toggleNotificationSound}
                      className="p-2 hover:bg-gray-100 rounded-lg"
                      title={notificationSound ? 'Désactiver le son' : 'Activer le son'}
                    >
                      {notificationSound ? <Bell size={16} /> : <BellOff size={16} />}
                    </button>
                    <button
                      onClick={markAllNotificationsAsRead}
                      className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                    >
                      Tout marquer comme lu
                    </button>
                    {notifications.length > 0 && (
                      <button
                        onClick={clearAllNotifications}
                        className="text-sm text-red-600 hover:text-red-800 font-medium"
                      >
                        Tout effacer
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  <button
                    onClick={sendTestNotification}
                    className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
                  >
                    Test
                  </button>
                </div>
              </div>
              
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <Bell className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">Aucune notification</p>
                  </div>
                ) : (
                  notifications.map(notification => {
                    const Icon = getNotificationIcon(notification.type);
                    const bgColors = {
                      info: 'bg-blue-50',
                      success: 'bg-green-50',
                      warning: 'bg-orange-50',
                      error: 'bg-red-50'
                    };
                    
                    return (
                      <div
                        key={notification.id}
                        className={`p-4 border-b border-gray-100 hover:bg-gray-50 ${!notification.read ? bgColors[notification.type] : ''}`}
                      >
                        <div className="flex gap-3">
                          <div className="flex-shrink-0">
                            <Icon size={18} className={`mt-1 ${
                              notification.type === 'success' ? 'text-green-600' :
                              notification.type === 'error' ? 'text-red-600' :
                              notification.type === 'warning' ? 'text-orange-600' : 'text-blue-600'
                            }`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start">
                              <h4 className="font-medium text-gray-900">{notification.title}</h4>
                              <div className="flex gap-1">
                                {!notification.read && (
                                  <button
                                    onClick={() => markNotificationAsRead(notification.id)}
                                    className="text-gray-400 hover:text-gray-600"
                                    title="Marquer comme lu"
                                  >
                                    <EyeOff size={14} />
                                  </button>
                                )}
                                <button
                                  onClick={() => deleteNotification(notification.id)}
                                  className="text-gray-400 hover:text-red-600"
                                  title="Supprimer"
                                >
                                  <X size={14} />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <p className="text-xs text-gray-500 mt-2">
                              {notification.timestamp.toLocaleDateString()} à{' '}
                              {notification.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            {notification.action && (
                              <button
                                onClick={notification.action.onClick}
                                className="mt-2 text-sm text-blue-600 hover:text-blue-800 font-medium inline-flex items-center gap-1"
                              >
                                {notification.action.label}
                                <ExternalLink size={12} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
              
              <div className="p-4 border-t border-gray-100 text-center">
                <p className="text-sm text-gray-500">
                  {unreadNotificationsCount} notification(s) non lue(s)
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* En-tête avec recherche et filtres */}
      <div className="bg-gradient-to-r from-green-700 to-green-900 rounded-xl shadow-lg p-6 text-white">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center gap-3">
            <Truck className="w-8 h-8" />
            <div>
              <h1 className="text-2xl font-bold">Gestion des Convoyeurs</h1>
              <p className="text-green-200">
                {filteredConvoyors.length} convoyeur(s) sur {convoyors.length} total
                {unreadNotificationsCount > 0 && (
                  <span className="ml-2 bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {unreadNotificationsCount} nouvelle(s) notification(s)
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Barre de recherche */}
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un convoyeur (nom, téléphone, plaque...)"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-10 py-3 rounded-lg bg-white/10 border border-white/20 text-white placeholder-green-200 focus:outline-none focus:ring-2 focus:ring-white/50 focus:border-transparent"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-green-200 hover:text-white"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Filtres améliorés */}
        <div className="flex flex-wrap gap-3">
          {/* Filtre par statut avec dropdown */}
          <div className="relative">
            <div className="flex items-center gap-2">
              <Filter size={16} className="text-green-200" />
              <button
                onClick={() => {
                  setShowStatusDropdown(!showStatusDropdown);
                  setShowVehicleDropdown(false);
                }}
                className="bg-white/10 border border-white/20 text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/50 text-sm flex items-center gap-2 min-w-[150px] justify-between"
              >
                <span>
                  {statusFilter === 'all' ? 'Tous les statuts' : getStatusLabel(statusFilter)}
                </span>
                <ChevronDown size={16} className={`transition-transform ${showStatusDropdown ? 'rotate-180' : ''}`} />
              </button>
            </div>
            
            {showStatusDropdown && (
              <div className="absolute z-10 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 min-w-[200px]">
                <div className="p-1">
                  <button
                    onClick={() => {
                      setStatusFilter('all');
                      setShowStatusDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 text-sm ${statusFilter === 'all' ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-700'}`}
                  >
                    Tous les statuts
                  </button>
                  {statusOptions.map((option) => {
                    const Icon = option.icon;
                    return (
                      <button
                        key={option.value}
                        onClick={() => {
                          setStatusFilter(option.value);
                          setShowStatusDropdown(false);
                        }}
                        className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 text-sm flex items-center gap-2 ${statusFilter === option.value ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-700'}`}
                      >
                        <Icon size={14} />
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Filtre par véhicule avec dropdown */}
          <div className="relative">
            <div className="flex items-center gap-2">
              <Truck size={16} className="text-green-200" />
              <button
                onClick={() => {
                  setShowVehicleDropdown(!showVehicleDropdown);
                  setShowStatusDropdown(false);
                }}
                className="bg-white/10 border border-white/20 text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/50 text-sm flex items-center gap-2 min-w-[150px] justify-between"
              >
                <span>
                  {vehicleFilter === 'all' ? 'Tous les véhicules' : vehicleFilter}
                </span>
                <ChevronDown size={16} className={`transition-transform ${showVehicleDropdown ? 'rotate-180' : ''}`} />
              </button>
            </div>
            
            {showVehicleDropdown && (
              <div className="absolute z-10 mt-1 bg-white rounded-lg shadow-lg border border-gray-200 min-w-[200px]">
                <div className="p-1">
                  <button
                    onClick={() => {
                      setVehicleFilter('all');
                      setShowVehicleDropdown(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 text-sm ${vehicleFilter === 'all' ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-700'}`}
                  >
                    Tous les véhicules
                  </button>
                  {vehicleTypes.map((type) => (
                    <button
                      key={type}
                      onClick={() => {
                        setVehicleFilter(type);
                        setShowVehicleDropdown(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded hover:bg-gray-100 text-sm flex items-center gap-2 ${vehicleFilter === type ? 'bg-green-50 text-green-700 font-medium' : 'text-gray-700'}`}
                    >
                      <Truck size={14} />
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Tri avec option "plus récents" */}
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-green-200" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-white/10 border border-white/20 text-white rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-white/50 text-sm"
            >
              <option value="newest">Plus récents</option>
              <option value="oldest">Plus anciens</option>
              <option value="name">Nom (A-Z)</option>
              <option value="status">Statut</option>
              <option value="rating">Meilleure note</option>
            </select>
          </div>

          {/* Bouton réinitialiser */}
          <button
            onClick={resetFilters}
            className="bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
          >
            <RefreshCw size={16} />
            Réinitialiser
          </button>

          {/* Bouton exporter */}
          <button
            onClick={exportToCSV}
            className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm"
          >
            <Download size={16} />
            Exporter
          </button>

          {/* Bouton nouveau convoyeur */}
          <button
            onClick={() => setShowForm(true)}
            className="bg-white hover:bg-gray-100 text-green-700 px-4 py-2 rounded-lg flex items-center gap-2 transition-colors font-semibold ml-auto"
          >
            <Plus size={18} />
            Nouveau Convoyeur
          </button>
        </div>
      </div>

      {/* Affichage des filtres actifs */}
      {(searchTerm || statusFilter !== 'all' || vehicleFilter !== 'all') && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-sm text-green-700 font-medium">Filtres actifs:</span>
            
            {searchTerm && (
              <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                Recherche: "{searchTerm}"
                <button onClick={() => setSearchTerm('')} className="text-green-600 hover:text-green-800">
                  <X size={14} />
                </button>
              </span>
            )}
            
            {statusFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                Statut: {getStatusLabel(statusFilter)}
                <button onClick={() => setStatusFilter('all')} className="text-green-600 hover:text-green-800">
                  <X size={14} />
                </button>
              </span>
            )}
            
            {vehicleFilter !== 'all' && (
              <span className="inline-flex items-center gap-1 bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
                Véhicule: {vehicleFilter}
                <button onClick={() => setVehicleFilter('all')} className="text-green-600 hover:text-green-800">
                  <X size={14} />
                </button>
              </span>
            )}
            
            <button
              onClick={resetFilters}
              className="text-green-700 hover:text-green-900 text-sm font-medium ml-auto flex items-center gap-1"
            >
              <X size={14} />
              Tout effacer
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold">
              {editingId ? 'Modifier le Convoyeur' : 'Nouveau Convoyeur'}
            </h3>
            <div className="flex gap-2">
              <button
                onClick={() => addAlert('Besoin d\'aide ? Contactez le support', 'info')}
                className="text-blue-600 hover:text-blue-800 text-sm flex items-center gap-1"
              >
                <Info size={14} />
                Aide
              </button>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom complet *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Téléphone *
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de véhicule *
                </label>
                <select
                  value={formData.vehicle_type}
                  onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  required
                >
                  <option value="">Sélectionner...</option>
                  <option value="Camion">Camion</option>
                  <option value="Camionnette">Camionnette</option>
                  <option value="Moto">Moto</option>
                  <option value="Voiture">Voiture</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Plaque d'immatriculation *
                </label>
                <input
                  type="text"
                  value={formData.vehicle_plate}
                  onChange={(e) => setFormData({ ...formData, vehicle_plate: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Statut *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  required
                >
                  {statusOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Localisation actuelle
                </label>
                <input
                  type="text"
                  value={formData.current_location}
                  onChange={(e) => setFormData({ ...formData, current_location: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600 focus:border-transparent"
                  placeholder="Ex: Casablanca, Centre-ville"
                />
              </div>
            </div>
            <div className="text-sm text-gray-500">
              <Info size={14} className="inline mr-1" />
              Les champs marqués d'un * sont obligatoires
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  addAlert('Formulaire réinitialisé', 'info');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg transition-colors flex items-center gap-2"
              >
                {editingId ? (
                  <>
                    <Edit2 size={16} />
                    Mettre à jour
                  </>
                ) : (
                  <>
                    <Plus size={16} />
                    Créer le convoyeur
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredConvoyors.map((conveyor) => {
          const StatusIcon = getStatusIcon(conveyor.status);
          
          return (
            <div 
              key={conveyor.id} 
              id={`conveyor-${conveyor.id}`}
              className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-green-100 p-3 rounded-lg">
                    <Truck className="w-6 h-6 text-green-700" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">{conveyor.name}</h3>
                    <div className="flex items-center gap-1 text-yellow-500 text-sm">
                      <Star size={14} fill="currentColor" />
                      <span className="font-medium">{conveyor.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(conveyor.status)} flex items-center gap-1`}>
                  <StatusIcon size={12} />
                  {getStatusLabel(conveyor.status)}
                </span>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={16} />
                  <span>{conveyor.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Truck size={16} />
                  <span>{conveyor.vehicle_type} - {conveyor.vehicle_plate}</span>
                </div>
                {conveyor.current_location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={16} />
                    <span>{conveyor.current_location}</span>
                  </div>
                )}
                {conveyor.created_at && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar size={14} />
                    <span>Créé le {new Date(conveyor.created_at).toLocaleDateString()}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-4 border-t border-gray-100">
                <button
                  onClick={() => handleEdit(conveyor)}
                  className="flex-1 px-3 py-2 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Edit2 size={16} />
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(conveyor.id)}
                  className="flex-1 px-3 py-2 bg-red-50 hover:bg-red-100 text-red-700 rounded-lg flex items-center justify-center gap-2 transition-colors"
                >
                  <Trash2 size={16} />
                  Supprimer
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredConvoyors.length === 0 && convoyors.length > 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border-2 border-dashed border-gray-200">
          <Truck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-semibold text-gray-700 mb-2">Aucun résultat trouvé</h3>
          <p className="text-gray-500 mb-6">
            Essayez de modifier vos critères de recherche ou de filtres
          </p>
          <button
            onClick={resetFilters}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-medium inline-flex items-center gap-2"
          >
            <RefreshCw size={20} />
            Réinitialiser les filtres
          </button>
        </div>
      ) : convoyors.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-100">
          <Truck className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <p className="text-gray-600">Aucun convoyeur enregistré</p>
          <p className="text-sm text-gray-500 mt-1">Cliquez sur "Nouveau Convoyeur" pour commencer</p>
        </div>
      ) : null}

      {/* Statistiques de filtrage */}
      {convoyors.length > 0 && filteredConvoyors.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-100 p-4">
          <div className="flex flex-col sm:flex-row justify-between items-center">
            <p className="text-gray-600 text-sm">
              Affichage de <span className="font-semibold text-green-700">{filteredConvoyors.length}</span> convoyeur(s) sur {convoyors.length}
              {statusFilter !== 'all' && (
                <span className="ml-2">
                  • Statut: <span className="font-medium">{getStatusLabel(statusFilter)}</span>
                </span>
              )}
              {vehicleFilter !== 'all' && (
                <span className="ml-2">
                  • Véhicule: <span className="font-medium">{vehicleFilter}</span>
                </span>
              )}
              {sortBy === 'newest' && (
                <span className="ml-2">
                  • Tri: <span className="font-medium">Plus récents</span>
                </span>
              )}
            </p>
            
            <div className="flex items-center gap-4 mt-2 sm:mt-0">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-gray-600">
                  {convoyors.filter(c => c.status === 'available').length} disponibles
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-orange-500 rounded-full"></div>
                <span className="text-gray-600">
                  {convoyors.filter(c => c.status === 'busy').length} occupés
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
                <span className="text-gray-600">
                  {convoyors.filter(c => c.status === 'offline').length} hors ligne
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}