import { useMemo, useState } from 'react'
import { useLocalStorage } from '../hooks/useLocalStorage'
import './RecipeApp.css'

const STORAGE_KEY = 'cookbook-recipes-v1'

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

function clampNumber(value, min, max) {
  const n = Number(value)
  if (Number.isNaN(n)) return min
  return Math.min(max, Math.max(min, n))
}

function formatAmount(amount) {
  if (amount === 0) return '0'
  const fixed = Number.parseFloat(amount.toFixed(2))
  return Number.isInteger(fixed) ? fixed.toString() : fixed.toString()
}

const initialRecipes = [
  {
    id: createId(),
    name: 'Classic Pancakes',
    servings: 4,
    ingredients: [
      { id: createId(), name: 'All-purpose flour', amount: 1.5, unit: 'cups' },
      { id: createId(), name: 'Milk', amount: 1.25, unit: 'cups' },
      { id: createId(), name: 'Egg', amount: 1, unit: 'large' },
      { id: createId(), name: 'Baking powder', amount: 3.5, unit: 'tsp' },
      { id: createId(), name: 'Salt', amount: 0.5, unit: 'tsp' },
      { id: createId(), name: 'Butter (melted)', amount: 3, unit: 'tbsp' },
    ],
    instructions:
      'In a bowl, whisk flour, baking powder, and salt. In another bowl, whisk milk, egg, and melted butter. Pour wet into dry and stir until just combined. Cook on a hot griddle until bubbles form, then flip and cook until golden.',
  },
]

function useFilteredRecipes(recipes, search) {
  const normalized = search.trim().toLowerCase()
  return useMemo(() => {
    if (!normalized) return recipes
    return recipes.filter((recipe) => {
      if (recipe.name.toLowerCase().includes(normalized)) return true
      return recipe.ingredients.some((ing) =>
        ing.name.toLowerCase().includes(normalized)
      )
    })
  }, [recipes, normalized])
}

function RecipeList({ recipes, selectedId, onSelect, search, onSearch, onAdd }) {
  return (
    <div className="recipe-list">
      <div className="recipe-list__header">
        <h2>Recipes</h2>
        <button className="primary" type="button" onClick={onAdd}>
          + New
        </button>
      </div>
      <input
        value={search}
        onChange={(e) => onSearch(e.target.value)}
        placeholder="Search by name or ingredient"
        className="recipe-search"
        type="search"
        aria-label="Search recipes"
      />
      {recipes.length === 0 ? (
        <div className="empty">No recipes match your search.</div>
      ) : (
        <ul className="recipe-list__items">
          {recipes.map((recipe) => (
            <li key={recipe.id}>
              <button
                type="button"
                className={`recipe-card ${recipe.id === selectedId ? 'selected' : ''}`}
                onClick={() => onSelect(recipe.id)}
              >
                <span className="recipe-title">{recipe.name}</span>
                <span className="recipe-meta">{recipe.servings} servings</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function IngredientRow({ ingredient, onChange, onRemove }) {
  return (
    <div className="ingredient-row">
      <input
        className="ingredient-name"
        value={ingredient.name}
        onChange={(e) => onChange({ ...ingredient, name: e.target.value })}
        placeholder="Ingredient"
      />
      <input
        className="ingredient-amount"
        value={ingredient.amount}
        onChange={(e) =>
          onChange({ ...ingredient, amount: Number(e.target.value) })
        }
        type="number"
        min="0"
        step="0.01"
        placeholder="Amount"
      />
      <input
        className="ingredient-unit"
        value={ingredient.unit}
        onChange={(e) => onChange({ ...ingredient, unit: e.target.value })}
        placeholder="Unit"
      />
      <button className="secondary" type="button" onClick={onRemove}>
        ×
      </button>
    </div>
  )
}

function RecipeForm({ recipe, onCancel, onSave }) {
  const [name, setName] = useState(recipe?.name ?? '')
  const [servings, setServings] = useState(recipe?.servings ?? 1)
  const [instructions, setInstructions] = useState(recipe?.instructions ?? '')
  const [ingredients, setIngredients] = useState(
    recipe?.ingredients ?? [
      { id: createId(), name: '', amount: 0, unit: '' },
    ]
  )

  const canSave = name.trim() && servings > 0 && ingredients.some((ing) => ing.name.trim())

  function updateIngredient(id, next) {
    setIngredients((prev) => prev.map((ing) => (ing.id === id ? next : ing)))
  }

  function removeIngredient(id) {
    setIngredients((prev) => prev.filter((ing) => ing.id !== id))
  }

  function addIngredient() {
    setIngredients((prev) => [
      ...prev,
      { id: createId(), name: '', amount: 0, unit: '' },
    ])
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (!canSave) return

    const cleaned = {
      id: recipe?.id ?? createId(),
      name: name.trim(),
      servings: Math.max(1, Number(servings) || 1),
      instructions: instructions.trim(),
      ingredients: ingredients
        .filter((item) => item.name.trim())
        .map((item) => ({
          id: item.id,
          name: item.name.trim(),
          amount: Number(item.amount) || 0,
          unit: item.unit.trim(),
        })),
    }

    onSave(cleaned)
  }

  return (
    <form className="recipe-form" onSubmit={handleSubmit}>
      <header className="form-header">
        <h2>{recipe ? 'Edit Recipe' : 'New Recipe'}</h2>
      </header>
      <div className="field">
        <label>
          Name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Recipe name"
          />
        </label>
      </div>
      <div className="field">
        <label>
          Servings
          <input
            value={servings}
            onChange={(e) => setServings(clampNumber(e.target.value, 1, 1000))}
            type="number"
            min="1"
            step="1"
          />
        </label>
      </div>

      <section className="ingredients">
        <h3>Ingredients</h3>
        {ingredients.map((ingredient) => (
          <IngredientRow
            key={ingredient.id}
            ingredient={ingredient}
            onChange={(next) => updateIngredient(ingredient.id, next)}
            onRemove={() => removeIngredient(ingredient.id)}
          />
        ))}
        <button className="secondary" type="button" onClick={addIngredient}>
          + Add ingredient
        </button>
      </section>

      <div className="field">
        <label>
          Instructions
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Describe the steps..."
            rows={6}
          />
        </label>
      </div>

      <footer className="form-actions">
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="primary" disabled={!canSave}>
          Save recipe
        </button>
      </footer>
    </form>
  )
}

function RecipeDetail({ recipe, onEdit, onDelete }) {
  const [servings, setServings] = useState(recipe.servings)

  const scaledIngredients = useMemo(() => {
    const ratio = servings / recipe.servings
    return recipe.ingredients.map((ing) => ({
      ...ing,
      displayAmount: formatAmount(ing.amount * ratio),
    }))
  }, [recipe, servings])

  return (
    <div className="recipe-detail">
      <div className="detail-header">
        <h2>{recipe.name}</h2>
        <div className="detail-actions">
          <button className="secondary" type="button" onClick={onEdit}>
            Edit
          </button>
          <button
            className="danger"
            type="button"
            onClick={() => onDelete(recipe.id)}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="field">
        <label>
          Servings
          <input
            type="number"
            min="1"
            step="1"
            value={servings}
            onChange={(e) => setServings(clampNumber(e.target.value, 1, 1000))}
          />
        </label>
      </div>

      <section className="ingredients">
        <h3>Ingredients</h3>
        <ul className="ingredient-list">
          {scaledIngredients.map((ingredient) => (
            <li key={ingredient.id} className="ingredient-item">
              <span className="ingredient-amount">
                {ingredient.displayAmount}
              </span>
              <span className="ingredient-unit">{ingredient.unit}</span>
              <span className="ingredient-name">{ingredient.name}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="instructions">
        <h3>Instructions</h3>
        <p>{recipe.instructions}</p>
      </section>
    </div>
  )
}

export default function RecipeApp() {
  const [recipes, setRecipes] = useLocalStorage(STORAGE_KEY, initialRecipes)
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState(recipes[0]?.id ?? null)
  const [editingId, setEditingId] = useState(null)
  const filteredRecipes = useFilteredRecipes(recipes, search)

  const selectedRecipe = recipes.find((r) => r.id === selectedId)
  const editingRecipe = recipes.find((r) => r.id === editingId)

  function handleSelect(id) {
    setSelectedId(id)
    setEditingId(null)
  }

  function handleAdd() {
    setEditingId(null)
    setSelectedId(null)
  }

  function handleSave(recipe) {
    setRecipes((prev) => {
      const existing = prev.find((r) => r.id === recipe.id)
      if (existing) {
        return prev.map((r) => (r.id === recipe.id ? recipe : r))
      }
      return [recipe, ...prev]
    })
    setSelectedId(recipe.id)
    setEditingId(null)
  }

  function handleDelete(id) {
    setRecipes((prev) => prev.filter((r) => r.id !== id))
    setSelectedId((current) => (current === id ? null : current))
    setEditingId(null)
  }

  function handleEdit(id) {
    setEditingId(id)
  }

  const view = editingId !== null ? (
    <RecipeForm
      recipe={editingRecipe}
      onCancel={() => setEditingId(null)}
      onSave={handleSave}
    />
  ) : selectedRecipe ? (
    <RecipeDetail
      recipe={selectedRecipe}
      onEdit={() => handleEdit(selectedRecipe.id)}
      onDelete={handleDelete}
    />
  ) : (
    <div className="empty">
      <p>Select a recipe or create a new one to get started.</p>
    </div>
  )

  return (
    <div className="app">
      <header className="app-header">
        <h1>Cookbook</h1>
        <p className="subtitle">Search, scale, and store your favorite recipes.</p>
      </header>
      <main className="app-main">
        <RecipeList
          recipes={filteredRecipes}
          selectedId={selectedId}
          onSelect={handleSelect}
          search={search}
          onSearch={setSearch}
          onAdd={handleAdd}
        />
        <section className="detail-panel">{view}</section>
      </main>
      <footer className="app-footer">
        <small>Recipes are saved locally in your browser.</small>
      </footer>
    </div>
  )
}
