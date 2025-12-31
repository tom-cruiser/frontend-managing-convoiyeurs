import { useEffect, useState } from 'react';
import { Package, Truck, CheckCircle, Clock, TrendingUp, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Delivery, Conveyor } from '../lib/supabase';

type Stats = {
  totalDeliveries: number;
  activeDeliveries: number;
  completedDeliveries: number;
  totalConvoyors: number;
  availableConvoyors: number;
  busyConvoyors: number;
};

export function Dashboard() {
  const [stats, setStats] = useState<Stats>({
    totalDeliveries: 0,
    activeDeliveries: 0,
    completedDeliveries: 0,
    totalConvoyors: 0,
    availableConvoyors: 0,
    busyConvoyors: 0,
  });
  const [recentDeliveries, setRecentDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [deliveriesResult, convoyorsResult] = await Promise.all([
        supabase.from('deliveries').select('*').order('created_at', { ascending: false }),
        supabase.from('convoyeurs').select('*')
      ]);

      if (deliveriesResult.data) {
        const deliveries = deliveriesResult.data;
        setStats(prev => ({
          ...prev,
          totalDeliveries: deliveries.length,
          activeDeliveries: deliveries.filter(d => d.status === 'in_transit').length,
          completedDeliveries: deliveries.filter(d => d.status === 'delivered').length,
        }));
        setRecentDeliveries(deliveries.slice(0, 5));
      }

      if (convoyorsResult.data) {
        const convoyors = convoyorsResult.data;
        setStats(prev => ({
          ...prev,
          totalConvoyors: convoyors.length,
          availableConvoyors: convoyors.filter(c => c.status === 'available').length,
          busyConvoyors: convoyors.filter(c => c.status === 'busy').length,
        }));
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Livraisons Totales',
      value: stats.totalDeliveries,
      icon: Package,
      color: 'bg-gradient-to-br from-green-700 to-green-800',
      lightColor: 'bg-green-50',
      textColor: 'text-green-700',
      gradient: true
    },
    {
      title: 'En Transit',
      value: stats.activeDeliveries,
      icon: TrendingUp,
      color: 'bg-gradient-to-br from-orange-600 to-orange-700',
      lightColor: 'bg-orange-50',
      textColor: 'text-orange-600',
      gradient: true
    },
    {
      title: 'Livrées',
      value: stats.completedDeliveries,
      icon: CheckCircle,
      color: 'bg-gradient-to-br from-green-600 to-green-700',
      lightColor: 'bg-green-50',
      textColor: 'text-green-600',
      gradient: true
    },
    {
      title: 'Convoyeurs Actifs',
      value: stats.availableConvoyors,
      icon: Truck,
      color: 'bg-gradient-to-br from-green-700 to-green-900',
      lightColor: 'bg-green-50',
      textColor: 'text-green-700',
      gradient: true
    },
    {
      title: 'Convoyeurs Occupés',
      value: stats.busyConvoyors,
      icon: Users,
      color: 'bg-gradient-to-br from-amber-600 to-amber-700',
      lightColor: 'bg-amber-50',
      textColor: 'text-amber-600',
      gradient: true
    },
    {
      title: 'Total Convoyeurs',
      value: stats.totalConvoyors,
      icon: Truck,
      color: 'bg-gradient-to-br from-gray-700 to-gray-800',
      lightColor: 'bg-gray-50',
      textColor: 'text-gray-700',
      gradient: true
    },
  ];

  const getStatusBadge = (status: string) => {
    const badges = {
      pending: 'bg-yellow-100 text-yellow-800',
      in_transit: 'bg-green-100 text-green-800 border border-green-200',
      delivered: 'bg-green-50 text-green-700 border border-green-200',
      cancelled: 'bg-red-100 text-red-800',
    };
    const labels = {
      pending: 'En attente',
      in_transit: 'En transit',
      delivered: 'Livrée',
      cancelled: 'Annulée',
    };
    return (
      <span className={`px-3 py-1.5 rounded-full text-xs font-medium ${badges[status as keyof typeof badges]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const badges = {
      low: 'bg-gray-100 text-gray-800',
      medium: 'bg-green-100 text-green-800 border border-green-200',
      high: 'bg-orange-100 text-orange-800',
      urgent: 'bg-red-100 text-red-800',
    };
    const labels = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      urgent: 'Urgente',
    };
    return (
      <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${badges[priority as keyof typeof badges]}`}>
        {labels[priority as keyof typeof labels]}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 space-y-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-700"></div>
        <p className="text-gray-600">Chargement des données...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête avec titre */}
      <div className="bg-gradient-to-r from-green-700 to-green-900 rounded-xl shadow-lg p-6 text-white">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold">Tableau de Bord</h1>
            <p className="text-green-200 mt-1">Vue d'ensemble de vos opérations de transport</p>
          </div>
          <button
            onClick={loadData}
            className="bg-white/20 hover:bg-white/30 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
          >
            <Clock size={18} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Cartes de statistiques */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 hover:shadow-md transition-all duration-300 hover:-translate-y-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{stat.title}</p>
                <p className="text-3xl font-bold text-gray-900">{stat.value}</p>
              </div>
              <div className={`${stat.lightColor} p-3 rounded-xl shadow-sm`}>
                <stat.icon className={`w-6 h-6 ${stat.textColor}`} />
              </div>
            </div>
            {stat.gradient && (
              <div className={`mt-4 h-1.5 rounded-full ${stat.color}`}></div>
            )}
          </div>
        ))}
      </div>

      {/* Section Livraisons Récentes */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 bg-gradient-to-r from-green-50 to-green-50/30">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-green-700" />
            Livraisons Récentes
          </h2>
          <p className="text-sm text-gray-600 mt-1">Les 5 dernières livraisons enregistrées</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Enlèvement
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Livraison
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Priorité
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentDeliveries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                    <div className="flex flex-col items-center">
                      <Package className="w-12 h-12 text-gray-300 mb-2" />
                      <p className="text-gray-600">Aucune livraison pour le moment</p>
                      <p className="text-sm text-gray-500 mt-1">Les nouvelles livraisons apparaîtront ici</p>
                    </div>
                  </td>
                </tr>
              ) : (
                recentDeliveries.map((delivery) => (
                  <tr key={delivery.id} className="hover:bg-green-50/30 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-semibold text-gray-900">{delivery.customer_name}</div>
                      <div className="text-sm text-gray-500">{delivery.customer_phone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-[200px] truncate">{delivery.pickup_address}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 max-w-[200px] truncate">{delivery.delivery_address}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getPriorityBadge(delivery.priority)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(delivery.status)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {recentDeliveries.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50">
            <div className="flex justify-between items-center text-sm text-gray-600">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-600 rounded-full"></div>
                <span>Affichage de {recentDeliveries.length} livraisons récentes</span>
              </div>
              <button className="text-green-700 hover:text-green-800 font-medium text-sm transition-colors hover:underline">
                Voir toutes les livraisons →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Résumé rapide */}
      <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-green-800">{stats.totalConvoyors}</div>
            <div className="text-sm text-green-700 font-medium">Convoyeurs</div>
            <div className="text-xs text-green-600 mt-1">
              {stats.availableConvoyors} disponibles • {stats.busyConvoyors} occupés
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-800">{stats.totalDeliveries}</div>
            <div className="text-sm text-green-700 font-medium">Livraisons</div>
            <div className="text-xs text-green-600 mt-1">
              {stats.activeDeliveries} en transit • {stats.completedDeliveries} livrées
            </div>
          </div>
          <div className="text-center">
            <div className="text-3xl font-bold text-green-800">
              {stats.totalConvoyors > 0 ? Math.round((stats.availableConvoyors / stats.totalConvoyors) * 100) : 0}%
            </div>
            <div className="text-sm text-green-700 font-medium">Disponibilité</div>
            <div className="text-xs text-green-600 mt-1">
              Convoyeurs prêts à livrer
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}