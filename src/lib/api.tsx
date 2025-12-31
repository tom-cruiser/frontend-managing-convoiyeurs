const API_BASE_URL = 'http://localhost:5000/api';

export const api = {
  // Récupérer tous les convoyeurs
  async getConveyors() {
    try {
      const response = await fetch(`${API_BASE_URL}/conveyors`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Créer un convoyeur
  async createConveyor(conveyorData: any) {
    try {
      const response = await fetch(`${API_BASE_URL}/conveyors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(conveyorData),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Mettre à jour un convoyeur
  async updateConveyor(id: string, conveyorData: any) {
    try {
      const response = await fetch(`${API_BASE_URL}/conveyors/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(conveyorData),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Supprimer un convoyeur
  async deleteConveyor(id: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/conveyors/${id}`, {
        method: 'DELETE',
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => null);
        throw new Error(errorData?.message || `HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },

  // Récupérer les statistiques
  async getStats() {
    try {
      const response = await fetch(`${API_BASE_URL}/conveyors/stats`);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const data = await response.json();
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  },
};