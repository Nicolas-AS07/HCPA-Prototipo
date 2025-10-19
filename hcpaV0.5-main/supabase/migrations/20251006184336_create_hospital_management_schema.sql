/*
  # Hospital Management System Schema

  1. New Tables
    - `gestores` (managers)
      - `id` (uuid, primary key, references auth.users)
      - `nome` (text) - Manager name
      - `email` (text, unique) - Manager email
      - `setores` (text array) - Array of sectors the manager can access
      - `hospital_nome` (text) - Hospital name
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

    - `ferias` (vacations)
      - `id` (uuid, primary key)
      - `nome` (text) - Employee name
      - `matricula` (text) - Employee registration number
      - `setor` (text) - Department/sector
      - `inicio_ferias` (date) - Vacation start date
      - `fim_ferias` (date) - Vacation end date
      - `observacoes` (text) - Additional notes
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

    - `recados` (announcements)
      - `id` (uuid, primary key)
      - `gestor_id` (uuid, references gestores) - Manager who created the announcement
      - `text` (text) - Announcement content
      - `date` (date) - Date for the announcement (default: today)
      - `done` (boolean) - Completion status (default: false)
      - `tags` (text array) - Optional tags for categorization
      - `created_at` (timestamptz) - Record creation timestamp
      - `updated_at` (timestamptz) - Record update timestamp

  2. Security
    - Enable RLS on all tables
    - Managers can only read their own profile
    - Managers can only view vacation data for their assigned sectors
    - Managers can only manage their own announcements
    - All policies require authentication

  3. Indexes
    - Index on ferias(setor) for faster sector filtering
    - Index on ferias(inicio_ferias, fim_ferias) for date range queries
    - Index on recados(gestor_id, date) for announcement lookups
*/

-- Create gestores table
CREATE TABLE IF NOT EXISTS gestores (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text UNIQUE NOT NULL,
  setores text[] NOT NULL DEFAULT '{}',
  hospital_nome text NOT NULL DEFAULT 'Hospital',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create ferias table
CREATE TABLE IF NOT EXISTS ferias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  matricula text NOT NULL,
  setor text NOT NULL,
  inicio_ferias date NOT NULL,
  fim_ferias date NOT NULL,
  observacoes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create recados table
CREATE TABLE IF NOT EXISTS recados (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gestor_id uuid NOT NULL REFERENCES gestores(id) ON DELETE CASCADE,
  text text NOT NULL,
  date date NOT NULL DEFAULT CURRENT_DATE,
  done boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ferias_setor ON ferias(setor);
CREATE INDEX IF NOT EXISTS idx_ferias_dates ON ferias(inicio_ferias, fim_ferias);
CREATE INDEX IF NOT EXISTS idx_recados_gestor_date ON recados(gestor_id, date);

-- Enable Row Level Security
ALTER TABLE gestores ENABLE ROW LEVEL SECURITY;
ALTER TABLE ferias ENABLE ROW LEVEL SECURITY;
ALTER TABLE recados ENABLE ROW LEVEL SECURITY;

-- RLS Policies for gestores table
CREATE POLICY "Gestores can view own profile"
  ON gestores FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Gestores can update own profile"
  ON gestores FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- RLS Policies for ferias table
CREATE POLICY "Gestores can view vacations in their sectors"
  ON ferias FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM gestores
      WHERE gestores.id = auth.uid()
      AND ferias.setor = ANY(gestores.setores)
    )
  );

CREATE POLICY "Gestores can insert vacations in their sectors"
  ON ferias FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gestores
      WHERE gestores.id = auth.uid()
      AND ferias.setor = ANY(gestores.setores)
    )
  );

CREATE POLICY "Gestores can update vacations in their sectors"
  ON ferias FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM gestores
      WHERE gestores.id = auth.uid()
      AND ferias.setor = ANY(gestores.setores)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM gestores
      WHERE gestores.id = auth.uid()
      AND ferias.setor = ANY(gestores.setores)
    )
  );

CREATE POLICY "Gestores can delete vacations in their sectors"
  ON ferias FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM gestores
      WHERE gestores.id = auth.uid()
      AND ferias.setor = ANY(gestores.setores)
    )
  );

-- RLS Policies for recados table
CREATE POLICY "Gestores can view own announcements"
  ON recados FOR SELECT
  TO authenticated
  USING (gestor_id = auth.uid());

CREATE POLICY "Gestores can create own announcements"
  ON recados FOR INSERT
  TO authenticated
  WITH CHECK (gestor_id = auth.uid());

CREATE POLICY "Gestores can update own announcements"
  ON recados FOR UPDATE
  TO authenticated
  USING (gestor_id = auth.uid())
  WITH CHECK (gestor_id = auth.uid());

CREATE POLICY "Gestores can delete own announcements"
  ON recados FOR DELETE
  TO authenticated
  USING (gestor_id = auth.uid());

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_gestores_updated_at
  BEFORE UPDATE ON gestores
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ferias_updated_at
  BEFORE UPDATE ON ferias
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_recados_updated_at
  BEFORE UPDATE ON recados
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();
