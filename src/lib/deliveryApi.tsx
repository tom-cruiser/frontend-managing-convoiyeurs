const API_BASE_URL = 'http://localhost:5000/api';

type DeliveryData = {
  id?: string;
  recipient?: string;
  address?: string;
  status?: string;
  date?: string;
  // allow additional fields without using `any`
  [key: string]: unknown;
};

type Filters = Record<string, string>;

// Fonction utilitaire pour les appels API
const handleResponse = async (response: Response): Promise<any> => {
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error?.message || 'Erreur serveur');
  }
  return response.json();
};

// API pour les livraisons
export const deliveryApi = {
  // Récupérer toutes les livraisons
  async getDeliveries() {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries`);
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Créer une livraison
  async createDelivery(deliveryData: DeliveryData) {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(deliveryData)
      });
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Mettre à jour une livraison
  async updateDelivery(id: string, deliveryData: DeliveryData) {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(deliveryData)
      });
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Supprimer une livraison
  async deleteDelivery(id: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries/${id}`, {
        method: 'DELETE'
      });
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Rechercher des livraisons
  async searchDeliveries(query: string, filters: Filters = {}) {
    try {
      const params = new URLSearchParams({ q: query, ...filters });
      const response = await fetch(`${API_BASE_URL}/deliveries/search?${params}`);
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Récupérer les statistiques
  async getStats() {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries/stats`);
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Mettre à jour le statut
  async updateStatus(id: string, status: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/deliveries/${id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status })
      });
      const data = await handleResponse(response);
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }
};