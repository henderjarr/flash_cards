type CategoriesPanelProps = {
  categories: string[]
  newCategory: string
  onNewCategoryChange: (value: string) => void
  onAdd: () => void
  onRemove: (name: string) => void
}

export function CategoriesPanel({ categories, newCategory, onNewCategoryChange, onAdd, onRemove }: CategoriesPanelProps) {
  return (
    <section className="panel">
      <div className="panel-header">
        <div>
          <p className="eyebrow">Organize</p>
          <h2>Categories</h2>
        </div>
        <div className="panel-actions">
          <input
            className="edit-input"
            value={newCategory}
            onChange={(e) => onNewCategoryChange(e.target.value)}
            placeholder="Add category (e.g., law, bureaucracy)"
          />
          <button className="primary" onClick={onAdd}>Create</button>
        </div>
      </div>
      {categories.length === 0 ? (
        <div className="empty">No categories yet. Create one to file cards under it.</div>
      ) : (
        <div className="option-list">
          {categories.map((cat) => (
            <div key={cat} className="pill">
              <span>{cat}</span>
              <button className="ghost danger" onClick={() => onRemove(cat)}>×</button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
