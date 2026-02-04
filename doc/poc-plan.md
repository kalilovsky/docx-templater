# Plan de travail — POC Document Templating

**Destinataire** : Tech Lead  
**Objectif** : Valider avec le client la capacité à injecter des champs dynamiques dans un DOCX et générer un document rempli via formulaire.  
**Stack** : React 19, PrimeReact, SuperDoc + template-builder, docxtemplater  
**Persistance** : localStorage (aucun backend)

---

## Vue d'ensemble

Deux écrans :

1. **Éditeur de template** — L'utilisateur upload un DOCX, place des champs (texte, date, nombre) dans le document, et sauvegarde le template.
2. **Remplissage & export** — L'utilisateur sélectionne un template, remplit un formulaire dynamique généré depuis le schéma, et exporte le DOCX final.

---

## Architecture technique

### Structure projet

```
/src
  /pages
    TemplateEditorPage.tsx        ← Écran 1
    FormFillerPage.tsx            ← Écran 2
  /components
    /template-editor
      DocumentUploader.tsx        ← Drag & drop / sélection fichier DOCX
      EditorWrapper.tsx           ← Wrapper SuperDoc + template-builder
      FieldConfigDialog.tsx       ← Dialog PrimeReact pour configurer un champ (nom, type, requis)
      FieldListPanel.tsx          ← Sidebar : liste des champs insérés
    /form-filler
      TemplateSelector.tsx        ← Liste des templates sauvegardés
      DynamicForm.tsx             ← Génération dynamique du formulaire
      FormField.tsx               ← Rendu d'un champ selon son type
  /hooks
    useTemplateStorage.ts         ← CRUD localStorage pour les templates
  /services
    documentGenerator.ts          ← Logique docxtemplater (remplissage + export)
  /types
    template.types.ts             ← Interfaces TypeScript
```

### Modèle de données

```typescript
// template.types.ts

interface TemplateField {
  key: string;           // identifiant unique, ex: "nom_salarie"
  label: string;         // libellé affiché, ex: "Nom du salarié"
  type: "text" | "date" | "number";
  required: boolean;
}

interface TemplateSchema {
  id: string;            // uuid
  name: string;          // nom du template
  fields: TemplateField[];
  createdAt: string;     // ISO date
}
```

**Ce qui est en localStorage** : uniquement le `TemplateSchema` (les champs et leur config).  
**Ce qui n'est PAS en localStorage** : le fichier DOCX. Le document reste en mémoire côté client ou est ré-uploadé à chaque session.

### Flux de données

```
[Écran 1 — Éditeur]
Upload DOCX → SuperDoc affiche le document
   → L'utilisateur place des champs via template-builder ({{}})
   → Chaque champ ouvre un FieldConfigDialog (nom, type, requis)
   → Le schéma (fields[]) est sauvegardé en localStorage
   → Le DOCX avec placeholders est exporté depuis SuperDoc (téléchargement ou passage en mémoire vers l'écran 2)

[Écran 2 — Formulaire]
Upload du DOCX template (celui avec les placeholders)
   + Sélection du schéma correspondant depuis localStorage
   → DynamicForm génère les champs depuis fields[]
   → L'utilisateur remplit le formulaire
   → docxtemplater injecte les valeurs dans le DOCX uploadé
   → Téléchargement du DOCX final
```

---

## Découpage en phases

### Phase 0 — Setup projet

**Objectif** : Environnement de travail opérationnel.

| Tâche | Détail |
|-------|--------|
| Init React 19 + TypeScript | Vite ou CRA, au choix du dev |
| Installer PrimeReact | + thème (Lara ou équivalent) |
| Installer SuperDoc | `@harbour-enterprises/superdoc` |
| Installer template-builder | `@superdoc-dev/template-builder` |
| Installer docxtemplater | `docxtemplater` + `docxtemplater-binary` + `pizzip` |
| Routing | React Router — 2 routes : `/editor` et `/filler` |
| Structure dossiers | Selon l'arborescence ci-dessus |

**Critère de validation** : L'app démarre, les 2 routes sont accessibles, SuperDoc s'affiche à vide.

---

### Phase 1 — Upload et affichage DOCX

**Objectif** : Charger un fichier DOCX et l'afficher dans SuperDoc.

| Tâche | Détail |
|-------|--------|
| DocumentUploader | Zone de drop + input file. Accepte uniquement `.docx`. Utiliser PrimeReact `FileUpload` ou custom drag & drop |
| EditorWrapper | Initialiser SuperDoc avec le fichier uploadé. Le document doit être lisible et paginé |
| Gestion d'erreur | Fichier invalide → message d'erreur clair (PrimeReact `Toast`) |

**Critère de validation** : Upload d'un DOCX quelconque → affiché correctement dans SuperDoc.

---

### Phase 2 — Insertion de champs via template-builder

**Objectif** : L'utilisateur peut placer des champs dynamiques dans le document.

| Tâche | Détail |
|-------|--------|
| Intégration template-builder | Configurer le composant template-builder avec SuperDoc. Activer le trigger `{{` pour insérer un champ |
| FieldConfigDialog | À l'insertion d'un champ (`onFieldInsert`), ouvrir un `Dialog` PrimeReact. Champs du formulaire : `label` (InputText), `key` (auto-généré depuis label, éditable), `type` (Dropdown : text/date/number), `required` (Checkbox) |
| FieldListPanel | Sidebar affichant la liste des champs insérés. Chaque champ : label, type, bouton éditer, bouton supprimer. Utiliser PrimeReact `Listbox` ou `DataView` |
| Édition d'un champ | Clic sur "éditer" → ré-ouvre le FieldConfigDialog pré-rempli |
| Suppression d'un champ | Supprime du document ET de la liste |

**Critère de validation** : L'utilisateur tape `{{`, configure un champ, le voit dans le document ET dans la sidebar. Il peut éditer et supprimer.

---

### Phase 3 — Sauvegarde du schéma et export du template

**Objectif** : Persister le schéma des champs en localStorage et exporter le DOCX template.

| Tâche | Détail |
|-------|--------|
| useTemplateStorage hook | `saveSchema(schema)`, `getSchemas()`, `getSchema(id)`, `deleteSchema(id)`. Stocke sous la clé `poc-schemas` dans localStorage. Ne stocke que le `TemplateSchema` (champs), jamais le DOCX |
| Bouton "Sauvegarder le schéma" | Demande un nom de template (InputText dans un Dialog). Construit l'objet `TemplateSchema` (id + name + fields). Sauvegarde en localStorage |
| Bouton "Exporter le template DOCX" | Exporte le DOCX depuis SuperDoc (avec les placeholders insérés). Téléchargement classique côté client |
| Feedback | Toast de confirmation PrimeReact |

**Critère de validation** : Sauvegarder un schéma → fermer l'onglet → rouvrir → le schéma est toujours là. Le DOCX exporté contient les placeholders aux bons emplacements.

---

### Phase 4 — Formulaire dynamique

**Objectif** : Générer un formulaire à partir du schéma d'un template.

| Tâche | Détail |
|-------|--------|
| TemplateSelector | Deux étapes : (1) Upload du DOCX template (celui avec les placeholders). (2) Sélection du schéma correspondant depuis localStorage via PrimeReact `Dropdown` |
| DynamicForm | Itère sur `fields[]` et rend un `FormField` pour chaque entrée |
| FormField | `type: "text"` → PrimeReact `InputText`. `type: "date"` → PrimeReact `Calendar`. `type: "number"` → PrimeReact `InputNumber`. Affiche le `label` + indicateur requis (*) |
| Validation | Champs `required` : vérifier que non vide avant export. Afficher erreur inline (PrimeReact `Message`) |

**Critère de validation** : Sélectionner un template → le formulaire correspond exactement aux champs définis → la validation bloque si un champ requis est vide.

---

### Phase 5 — Génération et export DOCX

**Objectif** : Produire le document final rempli et le télécharger.

| Tâche | Détail |
|-------|--------|
| documentGenerator service | Charger le DOCX uploadé (ArrayBuffer) avec PizZip. Initialiser docxtemplater avec le document. Injecter les valeurs du formulaire (`doc.render(data)`). Générer le blob DOCX |
| Formatage des valeurs | `date` : formatter selon le format attendu (ex: `dd/MM/yyyy`). `number` : conserver le format numérique |
| Téléchargement | Générer un lien `<a>` avec `URL.createObjectURL` ou utiliser `file-saver`. Nom du fichier : `{nom_template}_rempli.docx` |
| Bouton "Exporter" | Déclenche validation → génération → téléchargement |

**Critère de validation** : Remplir le formulaire → exporter → ouvrir le DOCX dans Word → les valeurs sont correctement insérées aux bons emplacements.

---

## Risques identifiés

| Risque | Impact | Mitigation |
|--------|--------|------------|
| SuperDoc template-builder : documentation limitée / API instable | Bloquant Phase 2 | Prévoir 1 jour de spike pour valider l'intégration avant de coder les phases suivantes |
| Format des placeholders : le template-builder utilise peut-être un format différent de `{tag}` attendu par docxtemplater | Bloquant Phase 5 | Vérifier dès Phase 2 le format exact des placeholders dans le DOCX exporté. Adapter le mapping si besoin |
| Cohérence DOCX ↔ schéma : l'utilisateur doit uploader le bon DOCX avec le bon schéma en écran 2 | UX fragile | Acceptable pour le POC. En production, le backend associera les deux |
| Compatibilité SuperDoc avec React 19 | Bloquant Phase 0 | Tester en premier dans le setup |

---

## Spike recommandé (avant toute phase)

Avant de lancer les phases, le Tech Lead doit s'assurer des points suivants :

1. **SuperDoc + React 19** : créer un composant minimal, charger un DOCX, vérifier le rendu.
2. **template-builder** : activer le trigger `{{`, insérer un champ, exporter le DOCX, ouvrir le fichier exporté et vérifier que le placeholder est bien présent dans le XML.
3. **docxtemplater** : prendre le DOCX exporté à l'étape 2, le passer dans docxtemplater avec des données de test, vérifier que le remplissage fonctionne.

Si le spike échoue sur un de ces points, il faudra adapter l'architecture avant de continuer.

---

## Livrables attendus du POC

- [ ] Upload d'un DOCX → affichage fidèle dans le navigateur
- [ ] Insertion de champs typés (texte, date, nombre) dans le document
- [ ] Export du DOCX template (avec placeholders)
- [ ] Sauvegarde du schéma des champs en localStorage
- [ ] Écran 2 : upload du DOCX template + sélection du schéma → formulaire dynamique
- [ ] Validation des champs requis
- [ ] Export DOCX rempli et téléchargeable
- [ ] Le document exporté s'ouvre correctement dans Microsoft Word
