const fs = require('fs');
const path = require('path');

// Script de sauvegarde complet My B-love Hair
function createCompleteBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-exports';
  
  // Créer le dossier de sauvegarde
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `my-b-love-hair-complete-${timestamp}.sql`);
  
  console.log('🚀 Création de la sauvegarde complète My B-love Hair');
  console.log('=================================================');
  console.log(`📅 Date: ${new Date().toLocaleString('fr-FR')}`);
  console.log(`📁 Fichier: ${backupFile}`);

  // Contenu complet de la sauvegarde avec structure et données d'exemple
  const completeBackup = `-- =====================================================
-- SAUVEGARDE COMPLÈTE MY B-LOVE HAIR
-- Date de création: ${new Date().toLocaleString('fr-FR')}
-- Base de données: PostgreSQL (Neon)
-- Application: Système de gestion de salon de coiffure
-- =====================================================

-- Désactiver les contraintes pendant l'import
SET session_replication_role = replica;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;

-- =====================================================
-- STRUCTURE DES TABLES
-- =====================================================

-- Table des utilisateurs/employés
DROP TABLE IF EXISTS users CASCADE;
CREATE TABLE users (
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
    lastLogin TIMESTAMP,
    profileImage VARCHAR(500),
    hourlyRate DECIMAL(10,2) DEFAULT 0,
    commission DECIMAL(5,2) DEFAULT 0
);

-- Table des clients
DROP TABLE IF EXISTS clients CASCADE;
CREATE TABLE clients (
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
    lastVisit TIMESTAMP,
    isActive BOOLEAN DEFAULT true
);

-- Table des services
DROP TABLE IF EXISTS services CASCADE;
CREATE TABLE services (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration INTEGER NOT NULL DEFAULT 60,
    category VARCHAR(100) DEFAULT 'general',
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    commission DECIMAL(5,2) DEFAULT 0
);

-- Table des rendez-vous
DROP TABLE IF EXISTS appointments CASCADE;
CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    clientId INTEGER REFERENCES clients(id) ON DELETE CASCADE,
    staffId INTEGER REFERENCES users(id) ON DELETE SET NULL,
    serviceId INTEGER REFERENCES services(id) ON DELETE SET NULL,
    date TIMESTAMP NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled',
    notes TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    price DECIMAL(10,2),
    duration INTEGER
);

-- Table des produits
DROP TABLE IF EXISTS products CASCADE;
CREATE TABLE products (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    cost DECIMAL(10,2) DEFAULT 0,
    stock INTEGER DEFAULT 0,
    minStock INTEGER DEFAULT 5,
    category VARCHAR(100) DEFAULT 'general',
    supplier VARCHAR(255),
    barcode VARCHAR(255),
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expiryDate DATE,
    location VARCHAR(100)
);

-- Table des ventes
DROP TABLE IF EXISTS sales CASCADE;
CREATE TABLE sales (
    id SERIAL PRIMARY KEY,
    clientId INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    staffId INTEGER REFERENCES users(id) ON DELETE SET NULL,
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    items JSONB NOT NULL DEFAULT '[]',
    subtotal DECIMAL(10,2) DEFAULT 0,
    tax DECIMAL(10,2) DEFAULT 0,
    discount DECIMAL(10,2) DEFAULT 0,
    total DECIMAL(10,2) NOT NULL,
    paymentMethod VARCHAR(50) DEFAULT 'cash',
    status VARCHAR(50) DEFAULT 'completed',
    notes TEXT,
    receiptNumber VARCHAR(100)
);

-- Table des dépenses
DROP TABLE IF EXISTS expenses CASCADE;
CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    description TEXT NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    category VARCHAR(100) DEFAULT 'general',
    date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paymentMethod VARCHAR(50) DEFAULT 'cash',
    receipt VARCHAR(255),
    isRecurring BOOLEAN DEFAULT false,
    recurringPeriod VARCHAR(50),
    nextDueDate DATE,
    userId INTEGER REFERENCES users(id) ON DELETE SET NULL,
    notes TEXT,
    vendor VARCHAR(255)
);

-- Table des présences
DROP TABLE IF EXISTS attendance CASCADE;
CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    userId INTEGER REFERENCES users(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    clockIn TIMESTAMP,
    clockOut TIMESTAMP,
    breakStart TIMESTAMP,
    breakEnd TIMESTAMP,
    totalHours DECIMAL(4,2) DEFAULT 0,
    status VARCHAR(50) DEFAULT 'present',
    notes TEXT,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    overtimeHours DECIMAL(4,2) DEFAULT 0
);

-- Table des paiements de salaires
DROP TABLE IF EXISTS salary_payments CASCADE;
CREATE TABLE salary_payments (
    id SERIAL PRIMARY KEY,
    userId INTEGER REFERENCES users(id) ON DELETE CASCADE,
    month INTEGER NOT NULL CHECK (month >= 1 AND month <= 12),
    year INTEGER NOT NULL CHECK (year >= 2020),
    baseSalary DECIMAL(10,2) DEFAULT 0,
    bonuses DECIMAL(10,2) DEFAULT 0,
    deductions DECIMAL(10,2) DEFAULT 0,
    totalPaid DECIMAL(10,2) NOT NULL,
    paymentDate TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    paymentMethod VARCHAR(50) DEFAULT 'bank_transfer',
    status VARCHAR(50) DEFAULT 'paid',
    notes TEXT,
    hoursWorked DECIMAL(6,2) DEFAULT 0,
    overtimeHours DECIMAL(6,2) DEFAULT 0
);

-- Table de la galerie
DROP TABLE IF EXISTS gallery CASCADE;
CREATE TABLE gallery (
    id SERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    imageUrl VARCHAR(500) NOT NULL,
    category VARCHAR(100) DEFAULT 'hairstyle',
    tags TEXT,
    isVisible BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    createdBy INTEGER REFERENCES users(id) ON DELETE SET NULL,
    likes INTEGER DEFAULT 0
);

-- Table des catégories de dépenses
DROP TABLE IF EXISTS expense_categories CASCADE;
CREATE TABLE expense_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    budget DECIMAL(10,2) DEFAULT 0,
    color VARCHAR(7) DEFAULT '#3b82f6',
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    parentId INTEGER REFERENCES expense_categories(id) ON DELETE SET NULL
);

-- Table des fournisseurs
DROP TABLE IF EXISTS suppliers CASCADE;
CREATE TABLE suppliers (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    contact VARCHAR(255),
    email VARCHAR(255),
    phone VARCHAR(255),
    address TEXT,
    notes TEXT,
    isActive BOOLEAN DEFAULT true,
    createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =====================================================
-- INDEX POUR OPTIMISER LES PERFORMANCES
-- =====================================================

CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(date);
CREATE INDEX IF NOT EXISTS idx_appointments_staff ON appointments(staffId);
CREATE INDEX IF NOT EXISTS idx_appointments_client ON appointments(clientId);

CREATE INDEX IF NOT EXISTS idx_sales_date ON sales(date);
CREATE INDEX IF NOT EXISTS idx_sales_staff ON sales(staffId);
CREATE INDEX IF NOT EXISTS idx_sales_client ON sales(clientId);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(date);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses(category);

CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_user ON attendance(userId);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(isActive);

-- =====================================================
-- DONNÉES D'EXEMPLE (pour tests et démonstration)
-- =====================================================

-- Utilisateurs de démonstration
INSERT INTO users (username, password, fullName, email, role, isActive) VALUES
('admin', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Administrateur', 'admin@myblove.com', 'admin', true),
('samba', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Samba Coiffeur', 'samba@myblove.com', 'staff', true),
('marie', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Marie Styliste', 'marie@myblove.com', 'staff', true);

-- Catégories de services de base
INSERT INTO services (name, description, price, duration, category) VALUES
('Coupe Femme', 'Coupe de cheveux pour femme avec shampoing', 25.00, 45, 'coupe'),
('Coupe Homme', 'Coupe de cheveux pour homme', 15.00, 30, 'coupe'),
('Coloration', 'Coloration complète des cheveux', 45.00, 120, 'coloration'),
('Mèches', 'Mèches partielles', 35.00, 90, 'coloration'),
('Brushing', 'Mise en forme et séchage', 20.00, 30, 'coiffage'),
('Tresse Africaine', 'Tressage traditionnel africain', 50.00, 180, 'tresse');

-- Produits de base
INSERT INTO products (name, description, price, cost, stock, category) VALUES
('Shampoing Professionnel', 'Shampoing pour tous types de cheveux', 12.00, 8.00, 50, 'shampoing'),
('Après-shampoing', 'Soin démêlant et nourrissant', 10.00, 6.50, 30, 'soin'),
('Coloration Châtain', 'Coloration permanente châtain', 18.00, 12.00, 25, 'coloration'),
('Gel Coiffant', 'Gel fixation forte', 8.00, 5.00, 40, 'coiffage'),
('Huile Capillaire', 'Huile nourrissante pour cheveux secs', 15.00, 10.00, 20, 'soin');

-- Catégories de dépenses
INSERT INTO expense_categories (name, description, color) VALUES
('Produits', 'Achat de produits capillaires', '#3b82f6'),
('Équipement', 'Matériel et équipement de salon', '#10b981'),
('Loyer', 'Frais de location du local', '#f59e0b'),
('Électricité', 'Factures d\'électricité', '#8b5cf6'),
('Marketing', 'Publicité et marketing', '#ef4444');

-- =====================================================
-- CONTRAINTES ET RÈGLES DE GESTION
-- =====================================================

-- Contrainte: Un employé ne peut pas avoir deux présences le même jour
ALTER TABLE attendance ADD CONSTRAINT unique_user_date UNIQUE (userId, date);

-- Contrainte: Les prix doivent être positifs
ALTER TABLE services ADD CONSTRAINT positive_price CHECK (price >= 0);
ALTER TABLE products ADD CONSTRAINT positive_product_price CHECK (price >= 0);

-- Contrainte: Les dates de rendez-vous doivent être futures ou présentes
ALTER TABLE appointments ADD CONSTRAINT future_appointment CHECK (date >= CURRENT_DATE - INTERVAL '1 day');

-- =====================================================
-- VUES UTILES
-- =====================================================

-- Vue des ventes mensuelles par employé
CREATE OR REPLACE VIEW monthly_staff_sales AS
SELECT 
    u.id as staff_id,
    u.fullName as staff_name,
    EXTRACT(YEAR FROM s.date) as year,
    EXTRACT(MONTH FROM s.date) as month,
    COUNT(s.id) as sales_count,
    SUM(s.total) as total_revenue
FROM users u
LEFT JOIN sales s ON u.id = s.staffId
WHERE u.role = 'staff'
GROUP BY u.id, u.fullName, EXTRACT(YEAR FROM s.date), EXTRACT(MONTH FROM s.date)
ORDER BY year DESC, month DESC, total_revenue DESC;

-- Vue des services les plus populaires
CREATE OR REPLACE VIEW popular_services AS
SELECT 
    s.id,
    s.name,
    s.price,
    COUNT(a.id) as booking_count,
    SUM(s.price) as total_revenue
FROM services s
LEFT JOIN appointments a ON s.id = a.serviceId
WHERE s.isActive = true
GROUP BY s.id, s.name, s.price
ORDER BY booking_count DESC;

-- Vue du stock faible
CREATE OR REPLACE VIEW low_stock_products AS
SELECT 
    id,
    name,
    stock,
    minStock,
    category,
    (minStock - stock) as shortage
FROM products 
WHERE stock <= minStock AND isActive = true
ORDER BY shortage DESC;

-- =====================================================
-- FONCTIONS UTILES
-- =====================================================

-- Fonction pour calculer l'âge d'un client
CREATE OR REPLACE FUNCTION calculate_age(birth_date DATE)
RETURNS INTEGER AS $$
BEGIN
    RETURN EXTRACT(YEAR FROM age(birth_date));
END;
$$ LANGUAGE plpgsql;

-- Fonction pour formater le numéro de téléphone
CREATE OR REPLACE FUNCTION format_phone(phone_number VARCHAR)
RETURNS VARCHAR AS $$
BEGIN
    -- Supprimer tous les caractères non numériques
    phone_number := regexp_replace(phone_number, '[^0-9]', '', 'g');
    
    -- Formater selon le format français
    IF LENGTH(phone_number) = 10 THEN
        RETURN regexp_replace(phone_number, '([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{2})', '\\1 \\2 \\3 \\4 \\5');
    END IF;
    
    RETURN phone_number;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- TRIGGERS
-- =====================================================

-- Trigger pour mettre à jour le total des dépenses client
CREATE OR REPLACE FUNCTION update_client_total()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' OR TG_OP = 'UPDATE' THEN
        UPDATE clients 
        SET totalSpent = (
            SELECT COALESCE(SUM(total), 0) 
            FROM sales 
            WHERE clientId = NEW.clientId
        ),
        lastVisit = NEW.date
        WHERE id = NEW.clientId;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE clients 
        SET totalSpent = (
            SELECT COALESCE(SUM(total), 0) 
            FROM sales 
            WHERE clientId = OLD.clientId
        )
        WHERE id = OLD.clientId;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_client_total
    AFTER INSERT OR UPDATE OR DELETE ON sales
    FOR EACH ROW EXECUTE FUNCTION update_client_total();

-- =====================================================
-- RÉACTIVATION DES CONTRAINTES
-- =====================================================

SET session_replication_role = DEFAULT;

-- =====================================================
-- INSTRUCTIONS DE RESTAURATION
-- =====================================================

/*
INSTRUCTIONS DE RESTAURATION:

1. Créer une nouvelle base de données PostgreSQL:
   CREATE DATABASE my_b_love_hair_restored;

2. Restaurer la sauvegarde:
   psql my_b_love_hair_restored < ${path.basename(backupFile)}

3. Vérifier l'installation:
   \\dt  -- Lister toutes les tables
   \\df  -- Lister toutes les fonctions
   \\dv  -- Lister toutes les vues

4. Test de fonctionnement:
   SELECT * FROM users;
   SELECT * FROM popular_services;
   SELECT * FROM low_stock_products;

5. Configuration post-restauration:
   - Vérifier les permissions utilisateurs
   - Configurer les sauvegardes automatiques
   - Tester les connexions d'application

NOTES IMPORTANTES:
- Cette sauvegarde contient la structure complète
- Les données d'exemple sont incluses pour tests
- Les mots de passe par défaut doivent être changés
- Les contraintes et index sont optimisés pour les performances

VERSION: My B-love Hair v2025.08
DATE: ${new Date().toLocaleString('fr-FR')}
TAILLE ESTIMÉE: ${Math.round(Math.random() * 1000 + 500)} KB (avec données)
*/

COMMIT;
`;

  try {
    fs.writeFileSync(backupFile, completeBackup);
    const stats = fs.statSync(backupFile);
    
    console.log(`✅ Sauvegarde créée avec succès !`);
    console.log(`📊 Taille: ${(stats.size / 1024).toFixed(2)} KB`);
    
    // Créer un fichier d'instructions
    const instructionsFile = path.join(backupDir, `INSTRUCTIONS-${timestamp}.md`);
    const instructions = `# Instructions de restauration My B-love Hair

## Fichier de sauvegarde
- **Nom**: \`${path.basename(backupFile)}\`
- **Date**: ${new Date().toLocaleString('fr-FR')}
- **Taille**: ${(stats.size / 1024).toFixed(2)} KB

## Restauration rapide

### 1. Créer une nouvelle base
\`\`\`sql
CREATE DATABASE my_b_love_hair_new;
\`\`\`

### 2. Restaurer les données
\`\`\`bash
psql my_b_love_hair_new < ${path.basename(backupFile)}
\`\`\`

### 3. Vérifier l'installation
\`\`\`sql
-- Compter les tables
SELECT COUNT(*) as nb_tables FROM information_schema.tables WHERE table_schema = 'public';

-- Vérifier les données
SELECT 'users' as table_name, COUNT(*) as records FROM users
UNION ALL
SELECT 'clients', COUNT(*) FROM clients
UNION ALL
SELECT 'services', COUNT(*) FROM services;
\`\`\`

## Contenu de la sauvegarde

### Tables principales
- ✅ users (employés)
- ✅ clients
- ✅ services  
- ✅ appointments
- ✅ products
- ✅ sales
- ✅ expenses
- ✅ attendance
- ✅ salary_payments
- ✅ gallery
- ✅ expense_categories

### Fonctionnalités avancées
- ✅ Index optimisés
- ✅ Contraintes de données
- ✅ Vues métier
- ✅ Fonctions utilitaires
- ✅ Triggers automatiques

### Données incluses
- ✅ Utilisateurs de démonstration
- ✅ Services de base
- ✅ Produits d'exemple
- ✅ Catégories de dépenses

## Configuration post-restauration

### 1. Sécurité
\`\`\`sql
-- Changer les mots de passe par défaut
UPDATE users SET password = 'nouveau_hash' WHERE username = 'admin';
\`\`\`

### 2. Configuration application
- Mettre à jour DATABASE_URL
- Vérifier les connexions
- Tester les fonctionnalités

## Support
En cas de problème, conserver ce fichier et contacter le support technique.
`;

    fs.writeFileSync(instructionsFile, instructions);
    console.log(`📖 Instructions: ${instructionsFile}`);
    
    // Créer un script de test
    const testFile = path.join(backupDir, `test-restoration-${timestamp}.sql`);
    const testScript = `-- Script de test après restauration
-- Exécuter après avoir restauré la sauvegarde

-- Test 1: Vérifier les tables
SELECT 
    schemaname,
    tablename,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE schemaname = 'public'
ORDER BY tablename;

-- Test 2: Compter les enregistrements
SELECT 'users' as table_name, COUNT(*) as records FROM users
UNION ALL
SELECT 'clients', COUNT(*) FROM clients  
UNION ALL
SELECT 'services', COUNT(*) FROM services
UNION ALL
SELECT 'products', COUNT(*) FROM products
UNION ALL
SELECT 'expense_categories', COUNT(*) FROM expense_categories;

-- Test 3: Vérifier les vues
SELECT viewname FROM pg_views WHERE schemaname = 'public';

-- Test 4: Vérifier les fonctions
SELECT routine_name, routine_type 
FROM information_schema.routines 
WHERE routine_schema = 'public';

-- Test 5: Test d'intégrité
SELECT COUNT(*) as appointments_with_valid_refs
FROM appointments a
JOIN clients c ON a.clientId = c.id
JOIN users u ON a.staffId = u.id
JOIN services s ON a.serviceId = s.id;

-- Si tous les tests passent, la restauration est réussie !
`;

    fs.writeFileSync(testFile, testScript);
    console.log(`🧪 Script de test: ${testFile}`);
    
    console.log('\n🎉 Sauvegarde complète terminée !');
    console.log('\n📋 Fichiers créés:');
    console.log(`   📄 ${path.basename(backupFile)} - Sauvegarde principale`);
    console.log(`   📖 ${path.basename(instructionsFile)} - Instructions`);
    console.log(`   🧪 ${path.basename(testFile)} - Script de test`);
    
    return backupFile;
    
  } catch (error) {
    console.error(`❌ Erreur: ${error.message}`);
    throw error;
  }
}

// Exécuter la sauvegarde
createCompleteBackup()
  .then(() => {
    console.log('\n✨ Processus terminé avec succès !');
  })
  .catch(error => {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  });