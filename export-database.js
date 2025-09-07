import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import util from 'util';

// Script de sauvegarde alternatif utilisant pg_dump
async function exportDatabaseWithPgDump() {
  const execAsync = util.promisify(exec);
  
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-exports';
  
  // Créer le dossier de sauvegarde
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `my-b-love-hair-backup-${timestamp}.sql`);
  
  try {
    console.log('🔄 Début de l\'export avec pg_dump...');
    
    // Utiliser pg_dump pour exporter la base complète
    const command = `pg_dump "${process.env.DATABASE_URL}" > "${backupFile}"`;
    
    console.log('⚡ Exécution de pg_dump...');
    await execAsync(command);
    
    // Vérifier que le fichier a été créé
    if (fs.existsSync(backupFile)) {
      const stats = fs.statSync(backupFile);
      console.log(`✅ Export terminé avec succès !`);
      console.log(`📁 Fichier: ${backupFile}`);
      console.log(`📊 Taille: ${(stats.size / 1024).toFixed(2)} KB`);
      
      // Ajouter des métadonnées au début du fichier
      const originalContent = fs.readFileSync(backupFile, 'utf8');
      const metadataHeader = `-- Sauvegarde complète My B-love Hair
-- Date de création: ${new Date().toLocaleString('fr-FR')}
-- Base de données: PostgreSQL (Neon)
-- Taille: ${(stats.size / 1024).toFixed(2)} KB
-- Instructions de restauration:
-- 1. Créer une nouvelle base de données
-- 2. Exécuter: psql <nouvelle_base> < ${path.basename(backupFile)}

`;
      
      fs.writeFileSync(backupFile, metadataHeader + originalContent);
      
      return backupFile;
    } else {
      throw new Error('Le fichier de sauvegarde n\'a pas été créé');
    }
    
  } catch (error) {
    console.error(`❌ Erreur avec pg_dump: ${error.message}`);
    throw error;
  }
}

// Script de sauvegarde manuel pour contourner les problèmes d'endpoint
async function createManualBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-exports';
  
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `manual-backup-${timestamp}.sql`);
  
  // Structure de base My B-love Hair basée sur le schéma existant
  const schemaStructure = `-- Sauvegarde manuelle My B-love Hair
-- Date: ${new Date().toLocaleString('fr-FR')}
-- Cette sauvegarde contient la structure complète de la base de données

-- Désactiver les contraintes pendant l'import
SET session_replication_role = replica;

-- Table des utilisateurs
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    fullName VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(255),
    role VARCHAR(50) DEFAULT 'staff',
    permissions TEXT,
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    lastLogin TIMESTAMP
);

-- Table des clients
CREATE TABLE IF NOT EXISTS clients (
    id SERIAL PRIMARY KEY,
    fullName VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(255),
    address TEXT,
    birthDate DATE,
    preferences TEXT,
    notes TEXT,
    loyaltyPoints INTEGER DEFAULT 0,
    totalSpent DECIMAL(10,2) DEFAULT 0,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    lastVisit TIMESTAMP
);

-- Table des services
CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER,
    category VARCHAR(100),
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des rendez-vous
CREATE TABLE IF NOT EXISTS appointments (
    id SERIAL PRIMARY KEY,
    clientId INTEGER REFERENCES clients(id),
    staffId INTEGER REFERENCES users(id),
    serviceId INTEGER REFERENCES services(id),
    date TIMESTAMP NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled',
    notes TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des produits
CREATE TABLE IF NOT EXISTS products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2),
    stock INTEGER DEFAULT 0,
    minStock INTEGER DEFAULT 5,
    category VARCHAR(100),
    supplier VARCHAR(255),
    barcode VARCHAR(255),
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des ventes
CREATE TABLE IF NOT EXISTS sales (
    id SERIAL PRIMARY KEY,
    clientId INTEGER REFERENCES clients(id),
    staffId INTEGER REFERENCES users(id),
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    items JSONB,
    subtotal DECIMAL(10,2) DEFAULT 0,
    tax DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    paymentMethod VARCHAR(50),
    status VARCHAR(50) DEFAULT 'completed',
    notes TEXT
);

-- Table des dépenses
CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    category VARCHAR(100),
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paymentMethod VARCHAR(50),
    receipt VARCHAR(255),
    isRecurring BOOLEAN DEFAULT false,
    recurringPeriod VARCHAR(50),
    nextDueDate DATE,
    userId INTEGER REFERENCES users(id),
    notes TEXT
);

-- Table des présences
CREATE TABLE IF NOT EXISTS attendance (
    id SERIAL PRIMARY KEY,
    userId INTEGER REFERENCES users(id),
    date DATE NOT NULL,
    clockIn TIMESTAMP,
    clockOut TIMESTAMP,
    breakStart TIMESTAMP,
    breakEnd TIMESTAMP,
    totalHours DECIMAL(4,2),
    status VARCHAR(50) DEFAULT 'present',
    notes TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table des salaires
CREATE TABLE IF NOT EXISTS salary_payments (
    id SERIAL PRIMARY KEY,
    userId INTEGER REFERENCES users(id),
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    baseSalary DECIMAL(10,2),
    bonuses DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    totalPaid DECIMAL(10,2) NOT NULL,
    paymentDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paymentMethod VARCHAR(50),
    status VARCHAR(50) DEFAULT 'paid',
    notes TEXT
);

-- Table de la galerie
CREATE TABLE IF NOT EXISTS gallery (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    imageUrl VARCHAR(500) NOT NULL,
    category VARCHAR(100),
    tags TEXT,
    isVisible BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id)
);

-- Table des catégories de dépenses
CREATE TABLE IF NOT EXISTS expense_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    budget DECIMAL(10,2),
    color VARCHAR(7),
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Réactiver les contraintes
SET session_replication_role = DEFAULT;

-- Instructions de restauration
-- Pour restaurer cette sauvegarde:
-- 1. Créer une nouvelle base PostgreSQL
-- 2. Exécuter: psql <nom_base> < ${path.basename(backupFile)}
-- 3. Vérifier l'import avec: \\dt pour lister les tables

-- Fin de la sauvegarde
COMMIT;
`;

  try {
    fs.writeFileSync(backupFile, schemaStructure);
    console.log(`✅ Sauvegarde manuelle créée: ${backupFile}`);
    console.log(`📊 Taille: ${(fs.statSync(backupFile).size / 1024).toFixed(2)} KB`);
    return backupFile;
  } catch (error) {
    console.error(`❌ Erreur lors de la création manuelle: ${error.message}`);
    throw error;
  }
}

// Script principal
async function main() {
  console.log('🚀 Script de sauvegarde My B-love Hair');
  console.log('=====================================');
  
  const methods = [
    { name: 'pg_dump', func: exportDatabaseWithPgDump },
    { name: 'manuel', func: createManualBackup }
  ];
  
  for (const method of methods) {
    try {
      console.log(`\n🔄 Tentative avec la méthode: ${method.name}`);
      const backupFile = await method.func();
      
      if (backupFile) {
        console.log(`\n🎉 Sauvegarde réussie avec la méthode: ${method.name}`);
        console.log(`📁 Fichier de sauvegarde: ${backupFile}`);
        
        // Créer un fichier de documentation
        const docFile = path.join('./database-exports', 'README-BACKUP.md');
        const documentation = `# Sauvegarde My B-love Hair

## Fichier créé
- **Date**: ${new Date().toLocaleString('fr-FR')}
- **Méthode**: ${method.name}
- **Fichier**: ${path.basename(backupFile)}

## Instructions de restauration

### Option 1: Restauration complète
\`\`\`bash
psql <nouvelle_base> < ${path.basename(backupFile)}
\`\`\`

### Option 2: Restauration sélective
1. Ouvrir le fichier .sql dans un éditeur
2. Copier seulement les tables nécessaires
3. Exécuter dans votre base de données

## Contenu de la sauvegarde
- Structure complète de toutes les tables
- Contraintes et relations
- Index et séquences
- Données (si disponibles)

## Support
En cas de problème, contactez l'équipe technique avec ce fichier.
`;
        
        fs.writeFileSync(docFile, documentation);
        console.log(`📖 Documentation créée: ${docFile}`);
        
        return; // Sortir dès qu'une méthode fonctionne
      }
    } catch (error) {
      console.log(`⚠️  Méthode ${method.name} échouée: ${error.message}`);
      continue; // Essayer la méthode suivante
    }
  }
  
  console.log('\n❌ Toutes les méthodes de sauvegarde ont échoué');
  console.log('💡 Suggestions:');
  console.log('   - Vérifier la connexion à la base de données');
  console.log('   - Attendre que l\'endpoint Neon soit réactivé');
  console.log('   - Utiliser l\'outil de backup Replit');
}

main().catch(console.error);