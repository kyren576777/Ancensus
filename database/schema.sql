-- Ancensus Database Schema
-- PostgreSQL Schema for genealogical data management

-- Users table for authentication and profile management
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    role VARCHAR(50) DEFAULT 'citizen',
    phone VARCHAR(20),
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Family trees table
CREATE TABLE family_trees (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    tree_name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Persons table for family tree members
CREATE TABLE persons (
    id SERIAL PRIMARY KEY,
    tree_id INTEGER REFERENCES family_trees(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    birth_date DATE,
    death_date DATE,
    gender VARCHAR(10),
    birth_place VARCHAR(255),
    death_place VARCHAR(255),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Relationships table for family connections
CREATE TABLE relationships (
    id SERIAL PRIMARY KEY,
    person1_id INTEGER REFERENCES persons(id) ON DELETE CASCADE,
    person2_id INTEGER REFERENCES persons(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- DNA profiles table
CREATE TABLE dna_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    dna_number VARCHAR(50) UNIQUE NOT NULL,
    lab_id VARCHAR(50),
    test_date DATE,
    ethnicity_prediction JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Census records table
CREATE TABLE census_records (
    id SERIAL PRIMARY KEY,
    year INTEGER NOT NULL,
    region VARCHAR(255) NOT NULL,
    household_data JSONB,
    population_data JSONB,
    source VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance optimization
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_persons_tree_id ON persons(tree_id);
CREATE INDEX idx_relationships_person1 ON relationships(person1_id);
CREATE INDEX idx_relationships_person2 ON relationships(person2_id);
CREATE INDEX idx_dna_profiles_user_id ON dna_profiles(user_id);
CREATE INDEX idx_census_records_year_region ON census_records(year, region);
