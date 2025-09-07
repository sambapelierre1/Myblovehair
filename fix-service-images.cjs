const fs = require('fs');
const path = require('path');
const { URLSearchParams } = require('url');

// Script pour nettoyer les références d'images invalides dans les services
async function fixServiceImages() {
  try {
    console.log('🔍 Vérification des images de services...');
    
    // Récupérer la liste des fichiers existants dans static/uploads/
    const uploadsDir = path.join(process.cwd(), 'static', 'uploads');
    const existingFiles = fs.existsSync(uploadsDir) ? fs.readdirSync(uploadsDir) : [];
    console.log(`📁 Fichiers trouvés dans static/uploads: ${existingFiles.length}`);
    
    // Récupérer les services via l'API
    const { default: fetch } = await import('node-fetch');
    const response = await fetch('http://localhost:5000/api/services', {
      headers: { 'X-Auth-User': '1' }
    });
    
    if (!response.ok) {
      throw new Error('Erreur lors de la récupération des services');
    }
    
    const services = await response.json();
    console.log(`📋 Services trouvés: ${services.length}`);
    
    let fixedCount = 0;
    let cleanedCount = 0;
    
    for (const service of services) {
      if (!service.imageUrl) continue;
      
      let needsUpdate = false;
      let newImageUrl = service.imageUrl;
      
      // Vérifier si l'URL contient l'ancien domaine
      if (service.imageUrl.includes('my-blovehair.replit.app') || service.imageUrl.includes('8486e805-c5ab-4862-80e7-572754ae3141-00-1hr2flu8o8dv2.riker.replit.dev')) {
        // Extraire juste le chemin
        const urlMatch = service.imageUrl.match(/https?:\/\/[^/]+(.+)/);
        if (urlMatch) {
          newImageUrl = urlMatch[1];
          needsUpdate = true;
          console.log(`🔄 Service ${service.id} (${service.name}): Correction domaine`);
        }
      }
      
      // Vérifier si le fichier existe
      let filename = '';
      if (newImageUrl.includes('/static/uploads/')) {
        filename = newImageUrl.split('/static/uploads/')[1];
      } else if (newImageUrl.includes('/uploads/')) {
        filename = newImageUrl.split('/uploads/')[1];
      }
      
      if (filename && !existingFiles.includes(filename)) {
        // Fichier n'existe pas, supprimer la référence
        console.log(`❌ Service ${service.id} (${service.name}): Image inexistante - ${filename}`);
        newImageUrl = null;
        needsUpdate = true;
        cleanedCount++;
      } else if (filename && existingFiles.includes(filename)) {
        // Fichier existe, normaliser l'URL
        if (!newImageUrl.startsWith('/static/uploads/')) {
          newImageUrl = `/static/uploads/${filename}`;
          needsUpdate = true;
          console.log(`✅ Service ${service.id} (${service.name}): URL normalisée`);
        }
      }
      
      // Mettre à jour le service si nécessaire
      if (needsUpdate) {
        const updateResponse = await fetch(`http://localhost:5000/api/services/${service.id}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            'X-Auth-User': '1'
          },
          body: JSON.stringify({
            imageUrl: newImageUrl
          })
        });
        
        if (updateResponse.ok) {
          fixedCount++;
          console.log(`✅ Service ${service.id} mis à jour`);
        } else {
          console.error(`❌ Erreur lors de la mise à jour du service ${service.id}`);
        }
      }
    }
    
    console.log('\n📊 Résumé:');
    console.log(`- Services corrigés: ${fixedCount}`);
    console.log(`- Références supprimées: ${cleanedCount}`);
    console.log(`- Fichiers existants: ${existingFiles.length}`);
    
  } catch (error) {
    console.error('Erreur:', error);
  }
}

// Exécuter le script
fixServiceImages();