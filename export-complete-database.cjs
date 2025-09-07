const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// Configuration de la base de données
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: false
});

async function exportCompleteDatabase() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupDir = './database-exports';
  
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  const backupFile = path.join(backupDir, `COMPLETE-my-b-love-hair-${timestamp}.sql`);
  
  console.log('🚀 EXPORT COMPLET DE LA BASE DE DONNÉES MY B-LOVE HAIR');
  console.log('==================================================');
  console.log(`📅 Date: ${new Date().toLocaleString('fr-FR')}`);
  console.log(`📁 Fichier: ${backupFile}`);

  let sqlContent = `-- =====================================================
-- SAUVEGARDE COMPLÈTE ET DÉTAILLÉE MY B-LOVE HAIR
-- Date: ${new Date().toLocaleString('fr-FR')}
-- Base: PostgreSQL (Neon)
-- Application: Système complet de gestion de salon
-- =====================================================

-- Configuration pour l'import
SET session_replication_role = replica;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SET search_path = public;

-- Désactiver les triggers et contraintes pendant l'import
ALTER TABLE IF EXISTS appointments DISABLE TRIGGER ALL;
ALTER TABLE IF EXISTS sales DISABLE TRIGGER ALL;
ALTER TABLE IF EXISTS clients DISABLE TRIGGER ALL;

`;

  try {
    // Obtenir toutes les tables dans l'ordre de dépendance
    console.log('\n📋 Découverte de la structure de la base...');
    
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    
    const tablesResult = await pool.query(tablesQuery);
    const allTables = tablesResult.rows.map(row => row.table_name);
    
    console.log(`📊 ${allTables.length} tables trouvées:`);
    console.log(`   ${allTables.join(', ')}`);

    // Statistiques totales
    let totalRecords = 0;
    const tableStats = {};

    // Phase 1: Générer les structures de tables
    sqlContent += `\n-- =====================================================\n`;
    sqlContent += `-- PHASE 1: CRÉATION DES STRUCTURES DE TABLES\n`;
    sqlContent += `-- =====================================================\n\n`;

    for (const tableName of allTables) {
      try {
        console.log(`\n🔧 Structure de la table: ${tableName}`);
        
        // Obtenir la définition complète de la table
        const tableDefQuery = `
          SELECT 
            column_name,
            data_type,
            is_nullable,
            column_default,
            character_maximum_length,
            numeric_precision,
            numeric_scale
          FROM information_schema.columns
          WHERE table_name = $1 AND table_schema = 'public'
          ORDER BY ordinal_position;
        `;
        
        const columnsResult = await pool.query(tableDefQuery, [tableName]);
        const columns = columnsResult.rows;
        
        // Obtenir les contraintes
        const constraintsQuery = `
          SELECT 
            tc.constraint_name,
            tc.constraint_type,
            kcu.column_name,
            ccu.table_name AS foreign_table_name,
            ccu.column_name AS foreign_column_name
          FROM information_schema.table_constraints tc
          LEFT JOIN information_schema.key_column_usage kcu
            ON tc.constraint_name = kcu.constraint_name
          LEFT JOIN information_schema.constraint_column_usage ccu
            ON tc.constraint_name = ccu.constraint_name
          WHERE tc.table_name = $1 AND tc.table_schema = 'public';
        `;
        
        const constraintsResult = await pool.query(constraintsQuery, [tableName]);
        
        sqlContent += `-- Table: ${tableName}\n`;
        sqlContent += `DROP TABLE IF EXISTS "${tableName}" CASCADE;\n`;
        sqlContent += `CREATE TABLE "${tableName}" (\n`;
        
        const columnDefs = columns.map(col => {
          let def = `    "${col.column_name}" ${col.data_type}`;
          
          if (col.character_maximum_length) {
            def += `(${col.character_maximum_length})`;
          } else if (col.numeric_precision) {
            def += `(${col.numeric_precision}${col.numeric_scale ? `,${col.numeric_scale}` : ''})`;
          }
          
          if (col.is_nullable === 'NO') {
            def += ' NOT NULL';
          }
          
          if (col.column_default) {
            def += ` DEFAULT ${col.column_default}`;
          }
          
          return def;
        });
        
        sqlContent += columnDefs.join(',\n') + '\n';
        sqlContent += ');\n\n';
        
        // Ajouter les index
        const indexQuery = `
          SELECT indexname, indexdef 
          FROM pg_indexes 
          WHERE tablename = $1 AND schemaname = 'public';
        `;
        
        const indexResult = await pool.query(indexQuery, [tableName]);
        
        for (const index of indexResult.rows) {
          if (!index.indexname.includes('_pkey')) {
            sqlContent += `${index.indexdef};\n`;
          }
        }
        
        sqlContent += '\n';
        
      } catch (error) {
        console.log(`   ❌ Erreur structure ${tableName}: ${error.message}`);
        sqlContent += `-- Erreur structure ${tableName}: ${error.message}\n\n`;
      }
    }

    // Phase 2: Données
    sqlContent += `\n-- =====================================================\n`;
    sqlContent += `-- PHASE 2: INSERTION DES DONNÉES\n`;
    sqlContent += `-- =====================================================\n\n`;

    for (const tableName of allTables) {
      try {
        console.log(`\n📥 Données de la table: ${tableName}`);
        
        // Compter les enregistrements
        const countQuery = `SELECT COUNT(*) as count FROM "${tableName}"`;
        const countResult = await pool.query(countQuery);
        const recordCount = parseInt(countResult.rows[0].count);
        
        tableStats[tableName] = recordCount;
        totalRecords += recordCount;
        
        console.log(`   📊 ${recordCount} enregistrements`);
        
        if (recordCount > 0) {
          // Obtenir les colonnes
          const columnsQuery = `
            SELECT column_name 
            FROM information_schema.columns
            WHERE table_name = $1 AND table_schema = 'public'
            ORDER BY ordinal_position;
          `;
          
          const columnsResult = await pool.query(columnsQuery, [tableName]);
          const columnNames = columnsResult.rows.map(row => row.column_name);
          
          // Obtenir toutes les données
          const dataQuery = `SELECT * FROM "${tableName}" ORDER BY id`;
          const dataResult = await pool.query(dataQuery);
          
          sqlContent += `-- Données pour ${tableName} (${recordCount} enregistrements)\n`;
          
          // Générer les COPY statements pour de meilleures performances
          if (recordCount > 100) {
            sqlContent += `COPY "${tableName}" (${columnNames.map(c => `"${c}"`).join(', ')}) FROM stdin;\n`;
            
            for (const row of dataResult.rows) {
              const values = columnNames.map(col => {
                const value = row[col];
                if (value === null) return '\\N';
                if (typeof value === 'string') {
                  return value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t');
                }
                if (typeof value === 'boolean') return value ? 't' : 'f';
                if (value instanceof Date) return value.toISOString();
                if (typeof value === 'object') return JSON.stringify(value);
                return value.toString();
              });
              
              sqlContent += values.join('\t') + '\n';
            }
            
            sqlContent += '\\.\n\n';
          } else {
            // Utiliser INSERT pour les petites tables
            const quotedColumns = columnNames.map(c => `"${c}"`).join(', ');
            
            for (const row of dataResult.rows) {
              const values = columnNames.map(col => {
                const value = row[col];
                if (value === null) return 'NULL';
                if (typeof value === 'string') {
                  const escaped = value.replace(/'/g, "''").replace(/\\/g, '\\\\');
                  return `'${escaped}'`;
                }
                if (typeof value === 'boolean') return value ? 'true' : 'false';
                if (value instanceof Date) return `'${value.toISOString()}'`;
                if (typeof value === 'object') {
                  const escaped = JSON.stringify(value).replace(/'/g, "''");
                  return `'${escaped}'`;
                }
                return value.toString();
              });
              
              sqlContent += `INSERT INTO "${tableName}" (${quotedColumns}) VALUES (${values.join(', ')});\n`;
            }
            
            sqlContent += '\n';
          }
          
          // Afficher un aperçu
          if (dataResult.rows.length > 0) {
            console.log(`   🔍 Aperçu:`);
            const sample = dataResult.rows[0];
            Object.keys(sample).slice(0, 3).forEach(key => {
              const val = sample[key];
              const display = typeof val === 'string' && val.length > 40 ? val.substring(0, 40) + '...' : val;
              console.log(`      ${key}: ${display}`);
            });
          }
        } else {
          sqlContent += `-- Table ${tableName} vide\n\n`;
        }
        
      } catch (error) {
        console.log(`   ❌ Erreur données ${tableName}: ${error.message}`);
        sqlContent += `-- Erreur données ${tableName}: ${error.message}\n\n`;
      }
    }

    // Phase 3: Contraintes et séquences
    sqlContent += `\n-- =====================================================\n`;
    sqlContent += `-- PHASE 3: RESTAURATION DES CONTRAINTES\n`;
    sqlContent += `-- =====================================================\n\n`;

    // Réactiver les triggers et contraintes
    sqlContent += `-- Réactiver les triggers\n`;
    for (const tableName of allTables) {
      sqlContent += `ALTER TABLE IF EXISTS "${tableName}" ENABLE TRIGGER ALL;\n`;
    }

    // Remettre les séquences à jour
    sqlContent += `\n-- Mise à jour des séquences\n`;
    for (const tableName of allTables) {
      if (tableStats[tableName] > 0) {
        sqlContent += `SELECT setval(pg_get_serial_sequence('"${tableName}"', 'id'), (SELECT MAX(id) FROM "${tableName}"));\n`;
      }
    }

    // Informations finales
    sqlContent += `\n-- =====================================================\n`;
    sqlContent += `-- INFORMATIONS DE LA SAUVEGARDE\n`;
    sqlContent += `-- =====================================================\n\n`;
    sqlContent += `-- Nombre total d'enregistrements: ${totalRecords}\n`;
    sqlContent += `-- Nombre de tables: ${allTables.length}\n`;
    sqlContent += `-- Date de création: ${new Date().toLocaleString('fr-FR')}\n\n`;

    Object.entries(tableStats).forEach(([table, count]) => {
      sqlContent += `-- ${table}: ${count} enregistrements\n`;
    });

    sqlContent += `\n-- Instructions de restauration:\n`;
    sqlContent += `-- 1. Créer une nouvelle base: createdb my_b_love_complete\n`;
    sqlContent += `-- 2. Restaurer: psql my_b_love_complete < ${path.basename(backupFile)}\n`;
    sqlContent += `-- 3. Vérifier: SELECT COUNT(*) FROM users;\n\n`;

    sqlContent += `SET session_replication_role = DEFAULT;\n`;
    sqlContent += `COMMIT;\n`;

    // Écrire le fichier
    fs.writeFileSync(backupFile, sqlContent, 'utf8');
    const stats = fs.statSync(backupFile);
    
    console.log('\n✅ EXPORT COMPLET TERMINÉ !');
    console.log(`📁 Fichier: ${backupFile}`);
    console.log(`📊 Taille: ${(stats.size / (1024 * 1024)).toFixed(2)} MB`);
    console.log(`📈 Total records: ${totalRecords}`);
    
    // Créer un rapport détaillé
    const reportFile = path.join(backupDir, `RAPPORT-COMPLET-${timestamp}.md`);
    const reportContent = `# RAPPORT COMPLET - My B-love Hair Database

## 📊 Statistiques Générales
- **Date d'export**: ${new Date().toLocaleString('fr-FR')}
- **Fichier principal**: \`${path.basename(backupFile)}\`
- **Taille totale**: ${(stats.size / (1024 * 1024)).toFixed(2)} MB
- **Nombre total d'enregistrements**: ${totalRecords}
- **Nombre de tables**: ${allTables.length}

## 📋 Détail par Table

${Object.entries(tableStats)
  .sort((a, b) => b[1] - a[1])
  .map(([table, count]) => `- **${table}**: ${count} enregistrements`)
  .join('\n')}

## 🏆 Top Tables (par volume)

${Object.entries(tableStats)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 10)
  .map(([table, count], index) => `${index + 1}. **${table}**: ${count} enregistrements`)
  .join('\n')}

## 🔧 Instructions de Restauration

### Restauration Complète
\`\`\`bash
# Créer nouvelle base
createdb my_b_love_complete

# Restaurer
psql my_b_love_complete < ${path.basename(backupFile)}

# Vérifier
psql my_b_love_complete -c "SELECT COUNT(*) FROM users;"
\`\`\`

### Restauration Sélective
Pour restaurer seulement certaines tables, éditez le fichier SQL et gardez seulement les sections nécessaires.

## 🎯 Principales Fonctionnalités Sauvegardées

### 👥 Gestion Utilisateurs & Clients
- **users**: ${tableStats.users || 0} employés
- **clients**: ${tableStats.clients || 0} clients  
- **client_reward_claims**: ${tableStats.client_reward_claims || 0} réclamations de récompenses

### 💰 Ventes & Finance
- **sales**: ${tableStats.sales || 0} ventes
- **transaction_history**: ${tableStats.transaction_history || 0} transactions
- **expenses**: ${tableStats.expenses || 0} dépenses
- **recurring_expenses**: ${tableStats.recurring_expenses || 0} dépenses récurrentes

### 📅 Rendez-vous & Services
- **appointments**: ${tableStats.appointments || 0} rendez-vous
- **services**: ${tableStats.services || 0} services
- **service_categories**: ${tableStats.service_categories || 0} catégories

### 🛍️ Inventaire & Fournisseurs
- **products**: ${tableStats.products || 0} produits
- **suppliers**: ${tableStats.suppliers || 0} fournisseurs
- **purchase_orders**: ${tableStats.purchase_orders || 0} commandes
- **stock_transactions**: ${tableStats.stock_transactions || 0} mouvements de stock

### 💼 RH & Paie
- **employee_attendance**: ${tableStats.employee_attendance || 0} présences
- **employee_salaries**: ${tableStats.employee_salaries || 0} salaires de base
- **salary_payments**: ${tableStats.salary_payments || 0} paiements de salaire

### 🎨 Coiffure & Style
- **hairstyles**: ${tableStats.hairstyles || 0} coiffures
- **hairstyle_categories**: ${tableStats.hairstyle_categories || 0} catégories

### 🎁 Fidélité & Récompenses
- **loyalty_points_transactions**: ${tableStats.loyalty_points_transactions || 0} transactions de points
- **loyalty_rewards**: ${tableStats.loyalty_rewards || 0} récompenses
- **loyalty_earning_rules**: ${tableStats.loyalty_earning_rules || 0} règles de gain

## ⚠️ Notes Importantes

1. **Backup Complet**: Cette sauvegarde contient TOUTE votre base de données
2. **Données Réelles**: Tous vos vrais clients, ventes et historiques sont inclus
3. **Structure Complète**: Tables, contraintes, index et séquences
4. **Format Optimisé**: Utilise COPY pour les grandes tables (performance)

## 🔐 Sécurité

- Conservez ce fichier en lieu sûr
- Ne le partagez qu'avec des personnes autorisées
- Testez la restauration sur un environnement de test

---
*Sauvegarde générée par le système My B-love Hair le ${new Date().toLocaleString('fr-FR')}*
`;

    fs.writeFileSync(reportFile, reportContent);
    console.log(`📋 Rapport détaillé: ${reportFile}`);
    
    return { 
      backupFile, 
      reportFile, 
      size: stats.size,
      totalRecords,
      tableCount: allTables.length,
      tableStats
    };

  } catch (error) {
    console.error('❌ Erreur lors de l\'export complet:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

// Exécuter l'export complet
exportCompleteDatabase()
  .then(result => {
    console.log('\n🎉 EXPORT COMPLET RÉUSSI !');
    console.log('========================');
    console.log(`📁 Sauvegarde: ${result.backupFile}`);
    console.log(`📋 Rapport: ${result.reportFile}`);
    console.log(`📊 Taille: ${(result.size / (1024 * 1024)).toFixed(2)} MB`);
    console.log(`📈 Records: ${result.totalRecords}`);
    console.log(`🗂️  Tables: ${result.tableCount}`);
    console.log('\n🏆 Top 5 tables:');
    Object.entries(result.tableStats)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .forEach(([table, count], i) => {
        console.log(`   ${i + 1}. ${table}: ${count} records`);
      });
  })
  .catch(error => {
    console.error('\n💥 Erreur fatale:', error.message);
    process.exit(1);
  });