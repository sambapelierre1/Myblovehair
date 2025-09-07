// Méthodes pour gérer les rôles personnalisés dans MemStorage

// Implémentation pour MemStorage
export function addCustomRoleMethodsToMemStorage(memStorage: any) {
  // Récupérer un rôle personnalisé par ID
  memStorage.getCustomRole = async function(id: number) {
    return this.customRoles.get(id);
  };

  // Récupérer un rôle personnalisé par nom
  memStorage.getCustomRoleByName = async function(name: string) {
    return Array.from(this.customRoles.values()).find(
      (role: any) => role.name.toLowerCase() === name.toLowerCase()
    );
  };

  // Créer un nouveau rôle personnalisé
  memStorage.createCustomRole = async function(insertRole: any) {
    const id = this.customRoleId++;
    const now = new Date();
    const customRole = { 
      ...insertRole, 
      id,
      createdAt: now,
      updatedAt: now,
      permissions: insertRole.permissions || [],
      isActive: insertRole.isActive ?? true
    };
    this.customRoles.set(id, customRole);
    return customRole;
  };

  // Mettre à jour un rôle personnalisé
  memStorage.updateCustomRole = async function(id: number, roleUpdate: any) {
    const role = this.customRoles.get(id);
    if (!role) return undefined;
    
    const updatedRole = { 
      ...role, 
      ...roleUpdate,
      updatedAt: new Date()
    };
    this.customRoles.set(id, updatedRole);
    return updatedRole;
  };

  // Supprimer un rôle personnalisé
  memStorage.deleteCustomRole = async function(id: number) {
    // Vérifier si le rôle est utilisé par des utilisateurs
    const inUse = Array.from(this.users.values()).some(
      (user: any) => user.role === this.customRoles.get(id)?.name
    );
    
    if (inUse) {
      return false; // Ne pas supprimer un rôle en cours d'utilisation
    }
    
    return this.customRoles.delete(id);
  };

  // Récupérer tous les rôles personnalisés
  memStorage.getAllCustomRoles = async function() {
    return Array.from(this.customRoles.values());
  };

  // Récupérer tous les rôles personnalisés actifs
  memStorage.getActiveCustomRoles = async function() {
    return Array.from(this.customRoles.values()).filter(
      (role: any) => role.isActive
    );
  };
}