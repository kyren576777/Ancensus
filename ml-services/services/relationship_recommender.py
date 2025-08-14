"""
Relationship Recommender Service
AI-powered recommendations for potential family relationships and connections
"""

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.preprocessing import StandardScaler
import networkx as nx
import logging
from typing import Dict, List, Any, Tuple, Optional
from collections import defaultdict
import json
from datetime import datetime, timedelta
import re

logger = logging.getLogger(__name__)

class RelationshipRecommender:
    """
    Advanced relationship recommendation system for genealogical connections
    """
    
    def __init__(self):
        self.similarity_model = None
        self.relationship_classifier = None
        self.scaler = StandardScaler()
        self.is_initialized = False
        
        # Relationship patterns and rules
        self.relationship_rules = {
            'parent_child': {
                'age_difference': (15, 50),
                'generation_gap': 1,
                'confidence_boost': 0.3
            },
            'sibling': {
                'age_difference': (0, 20),
                'generation_gap': 0,
                'confidence_boost': 0.2
            },
            'spouse': {
                'age_difference': (0, 15),
                'generation_gap': 0,
                'confidence_boost': 0.25
            },
            'grandparent_grandchild': {
                'age_difference': (35, 80),
                'generation_gap': 2,
                'confidence_boost': 0.2
            },
            'cousin': {
                'age_difference': (0, 30),
                'generation_gap': 0,
                'confidence_boost': 0.15
            }
        }
        
        # Name similarity patterns
        self.name_patterns = {
            'patronymic': ['son', 'sen', 'singh', 'kumar'],
            'matronymic': ['devi', 'kumari', 'bai'],
            'family_names': ['sharma', 'patel', 'singh', 'kumar', 'devi'],
            'regional_patterns': {
                'south_indian': ['an', 'ar', 'swamy', 'rao', 'reddy'],
                'north_indian': ['singh', 'sharma', 'gupta', 'agarwal'],
                'bengali': ['chatterjee', 'mukherjee', 'banerjee', 'sen'],
                'gujarati': ['patel', 'shah', 'desai', 'joshi']
            }
        }
        
        # Location-based relationship indicators
        self.location_indicators = {
            'same_village': 0.4,
            'same_district': 0.3,
            'same_state': 0.2,
            'neighboring_districts': 0.25,
            'migration_pattern': 0.3
        }

    def initialize(self):
        """Initialize relationship recommendation models"""
        try:
            logger.info("Initializing Relationship Recommender...")
            
            # Initialize similarity model
            self._initialize_similarity_model()
            
            # Initialize relationship classifier
            self._initialize_relationship_classifier()
            
            self.is_initialized = True
            logger.info("Relationship Recommender initialized successfully")
            
        except Exception as e:
            logger.error(f"Failed to initialize Relationship Recommender: {str(e)}")
            raise

    def _initialize_similarity_model(self):
        """Initialize person similarity model"""
        # In a real implementation, this would be a trained model
        self.similarity_model = RandomForestClassifier(
            n_estimators=100,
            max_depth=10,
            random_state=42
        )

    def _initialize_relationship_classifier(self):
        """Initialize relationship type classifier"""
        self.relationship_classifier = RandomForestClassifier(
            n_estimators=150,
            max_depth=12,
            random_state=42
        )

    def recommend(self, person_data: Dict[str, Any], 
                 family_tree_data: Dict[str, Any] = None,
                 dna_data: Dict[str, Any] = None) -> List[Dict[str, Any]]:
        """
        Generate relationship recommendations for a person
        """
        if not self.is_initialized:
            raise RuntimeError("Relationship Recommender not initialized")
        
        try:
            recommendations = []
            
            # Get potential matches from different sources
            name_matches = self._find_name_based_matches(person_data)
            location_matches = self._find_location_based_matches(person_data)
            date_matches = self._find_date_based_matches(person_data)
            
            if dna_data:
                dna_matches = self._find_dna_based_matches(person_data, dna_data)
                all_matches = name_matches + location_matches + date_matches + dna_matches
            else:
                all_matches = name_matches + location_matches + date_matches
            
            # Remove duplicates and score matches
            unique_matches = self._deduplicate_matches(all_matches)
            scored_matches = self._score_relationships(person_data, unique_matches)
            
            # Generate recommendations
            for match in scored_matches:
                if match['confidence'] > 0.3:  # Minimum confidence threshold
                    recommendation = self._create_recommendation(person_data, match)
                    recommendations.append(recommendation)
            
            # Sort by confidence and return top recommendations
            recommendations.sort(key=lambda x: x['confidence'], reverse=True)
            return recommendations[:20]  # Return top 20 recommendations
            
        except Exception as e:
            logger.error(f"Error in relationship recommendation: {str(e)}")
            raise

    def _find_name_based_matches(self, person_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Find potential matches based on name similarity"""
        matches = []
        person_name = person_data.get('name', '').lower()
        
        if not person_name:
            return matches
        
        # Generate mock matches based on name patterns
        name_parts = person_name.split()
        
        # Same surname matches
        if len(name_parts) > 1:
            surname = name_parts[-1]
            for i in range(5):  # Generate 5 mock matches
                match = {
                    'match_id': f'NAME_{i+1}',
                    'name': f'Mock Person {i+1} {surname}',
                    'match_type': 'name_similarity',
                    'similarity_score': np.random.uniform(0.6, 0.9),
                    'match_reason': f'Shared surname: {surname}',
                    'estimated_relationship': self._estimate_relationship_from_names(person_name, f'Mock Person {i+1} {surname}')
                }
                matches.append(match)
        
        # Patronymic/Matronymic matches
        for pattern in self.name_patterns['patronymic'] + self.name_patterns['matronymic']:
            if pattern in person_name:
                match = {
                    'match_id': f'PATTERN_{pattern}',
                    'name': f'Related Person {pattern.title()}',
                    'match_type': 'name_pattern',
                    'similarity_score': np.random.uniform(0.5, 0.8),
                    'match_reason': f'Shared name pattern: {pattern}',
                    'estimated_relationship': 'sibling' if pattern in self.name_patterns['patronymic'] else 'cousin'
                }
                matches.append(match)
        
        return matches

    def _find_location_based_matches(self, person_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Find potential matches based on location proximity"""
        matches = []
        locations = person_data.get('locations', [])
        
        if not locations:
            return matches
        
        for location in locations:
            # Generate mock location-based matches
            for i in range(3):
                match = {
                    'match_id': f'LOC_{location}_{i+1}',
                    'name': f'Person from {location} {i+1}',
                    'match_type': 'location_proximity',
                    'similarity_score': np.random.uniform(0.4, 0.7),
                    'match_reason': f'Same location: {location}',
                    'estimated_relationship': np.random.choice(['cousin', 'distant_relative', 'neighbor']),
                    'location': location
                }
                matches.append(match)
        
        return matches

    def _find_date_based_matches(self, person_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Find potential matches based on date proximity"""
        matches = []
        birth_date = person_data.get('birth_date')
        
        if not birth_date:
            return matches
        
        try:
            # Parse birth date
            if isinstance(birth_date, str):
                birth_year = int(birth_date.split('-')[0])
            else:
                birth_year = birth_date.year
            
            # Find people born in similar time periods
            for age_diff in [0, 1, 2, 5, 10, 20, 25]:
                match_year = birth_year + age_diff
                match = {
                    'match_id': f'DATE_{match_year}',
                    'name': f'Person born {match_year}',
                    'match_type': 'temporal_proximity',
                    'similarity_score': max(0.3, 1.0 - (age_diff / 50.0)),
                    'match_reason': f'Born within {age_diff} years',
                    'estimated_relationship': self._estimate_relationship_from_age_diff(age_diff),
                    'birth_year': match_year
                }
                matches.append(match)
        
        except (ValueError, AttributeError):
            logger.warning("Could not parse birth date for temporal matching")
        
        return matches

    def _find_dna_based_matches(self, person_data: Dict[str, Any], 
                               dna_data: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Find potential matches based on DNA similarity"""
        matches = []
        
        # Mock DNA-based matches
        for i in range(10):
            shared_dna = np.random.uniform(0.5, 25.0)  # Percentage of shared DNA
            
            match = {
                'match_id': f'DNA_{i+1}',
                'name': f'DNA Match {i+1}',
                'match_type': 'dna_similarity',
                'similarity_score': min(1.0, shared_dna / 25.0),
                'match_reason': f'{shared_dna:.1f}% shared DNA',
                'estimated_relationship': self._estimate_relationship_from_dna(shared_dna),
                'shared_dna_percentage': shared_dna,
                'confidence': min(0.95, shared_dna / 20.0)
            }
            matches.append(match)
        
        return matches

    def _deduplicate_matches(self, matches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Remove duplicate matches"""
        seen_names = set()
        unique_matches = []
        
        for match in matches:
            name = match.get('name', '').lower()
            if name not in seen_names:
                seen_names.add(name)
                unique_matches.append(match)
        
        return unique_matches

    def _score_relationships(self, person_data: Dict[str, Any], 
                           matches: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Score and rank potential relationships"""
        scored_matches = []
        
        for match in matches:
            # Calculate composite confidence score
            base_score = match.get('similarity_score', 0.5)
            
            # Apply relationship-specific boosts
            relationship = match.get('estimated_relationship', 'unknown')
            if relationship in self.relationship_rules:
                boost = self.relationship_rules[relationship]['confidence_boost']
                base_score += boost
            
            # Apply match type weights
            match_type = match.get('match_type', 'unknown')
            type_weights = {
                'dna_similarity': 1.0,
                'name_similarity': 0.7,
                'location_proximity': 0.5,
                'temporal_proximity': 0.4,
                'name_pattern': 0.6
            }
            
            weighted_score = base_score * type_weights.get(match_type, 0.5)
            
            # Normalize score
            final_confidence = min(1.0, max(0.0, weighted_score))
            
            match['confidence'] = final_confidence
            scored_matches.append(match)
        
        return scored_matches

    def _create_recommendation(self, person_data: Dict[str, Any], 
                             match: Dict[str, Any]) -> Dict[str, Any]:
        """Create a structured recommendation"""
        return {
            'recommendation_id': f"REC_{match['match_id']}",
            'target_person': person_data.get('name', 'Unknown'),
            'recommended_person': match.get('name', 'Unknown'),
            'estimated_relationship': match.get('estimated_relationship', 'unknown'),
            'confidence': match.get('confidence', 0.0),
            'evidence': {
                'match_type': match.get('match_type', 'unknown'),
                'similarity_score': match.get('similarity_score', 0.0),
                'match_reason': match.get('match_reason', 'No specific reason'),
                'shared_dna_percentage': match.get('shared_dna_percentage'),
                'location_overlap': match.get('location'),
                'birth_year_proximity': match.get('birth_year')
            },
            'next_steps': self._generate_next_steps(match),
            'research_suggestions': self._generate_research_suggestions(match),
            'confidence_factors': self._analyze_confidence_factors(match)
        }

    def _estimate_relationship_from_names(self, name1: str, name2: str) -> str:
        """Estimate relationship based on name similarity"""
        name1_parts = name1.lower().split()
        name2_parts = name2.lower().split()
        
        # Check for shared surnames
        if len(name1_parts) > 1 and len(name2_parts) > 1:
            if name1_parts[-1] == name2_parts[-1]:
                return 'sibling'  # Same surname suggests sibling relationship
        
        # Check for patronymic patterns
        for part1 in name1_parts:
            for part2 in name2_parts:
                if part1 in part2 or part2 in part1:
                    return 'cousin'
        
        return 'distant_relative'

    def _estimate_relationship_from_age_diff(self, age_diff: int) -> str:
        """Estimate relationship based on age difference"""
        if age_diff == 0:
            return 'twin'
        elif age_diff <= 5:
            return 'sibling'
        elif age_diff <= 15:
            return 'cousin'
        elif 20 <= age_diff <= 40:
            return 'parent_child'
        elif 40 <= age_diff <= 70:
            return 'grandparent_grandchild'
        else:
            return 'distant_relative'

    def _estimate_relationship_from_dna(self, shared_dna: float) -> str:
        """Estimate relationship based on shared DNA percentage"""
        if shared_dna >= 45:
            return 'parent_child'
        elif shared_dna >= 35:
            return 'full_sibling'
        elif shared_dna >= 20:
            return 'half_sibling'
        elif shared_dna >= 15:
            return 'grandparent_grandchild'
        elif shared_dna >= 10:
            return 'first_cousin'
        elif shared_dna >= 5:
            return 'second_cousin'
        elif shared_dna >= 2:
            return 'third_cousin'
        else:
            return 'distant_relative'

    def _generate_next_steps(self, match: Dict[str, Any]) -> List[str]:
        """Generate actionable next steps for the recommendation"""
        steps = []
        
        match_type = match.get('match_type', 'unknown')
        
        if match_type == 'dna_similarity':
            steps.extend([
                'Contact the DNA match through the testing platform',
                'Compare family trees to find common ancestors',
                'Share known family information to verify connection'
            ])
        elif match_type == 'name_similarity':
            steps.extend([
                'Research genealogical records for both families',
                'Look for common ancestors with similar names',
                'Check historical documents from the same region'
            ])
        elif match_type == 'location_proximity':
            steps.extend([
                'Search local historical records and archives',
                'Contact local genealogical societies',
                'Look for census records from the shared location'
            ])
        
        steps.append('Document any findings in your family tree')
        return steps

    def _generate_research_suggestions(self, match: Dict[str, Any]) -> List[str]:
        """Generate research suggestions"""
        suggestions = [
            'Search census records for both families',
            'Look for birth, marriage, and death certificates',
            'Check immigration and passenger ship records',
            'Examine land ownership records',
            'Search newspaper archives for family mentions',
            'Contact local historical societies',
            'Interview elderly family members',
            'Check church and religious organization records'
        ]
        
        # Add specific suggestions based on match type
        match_type = match.get('match_type', 'unknown')
        
        if match_type == 'dna_similarity':
            suggestions.insert(0, 'Upload DNA results to multiple platforms for more matches')
        elif match_type == 'location_proximity':
            location = match.get('location')
            if location:
                suggestions.insert(0, f'Focus research on {location} area records')
        
        return suggestions[:8]  # Return top 8 suggestions

    def _analyze_confidence_factors(self, match: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze factors contributing to confidence score"""
        factors = {
            'positive_factors': [],
            'negative_factors': [],
            'neutral_factors': []
        }
        
        confidence = match.get('confidence', 0.0)
        match_type = match.get('match_type', 'unknown')
        
        # Positive factors
        if confidence > 0.7:
            factors['positive_factors'].append('High similarity score')
        
        if match_type == 'dna_similarity':
            factors['positive_factors'].append('DNA evidence provides strong support')
        
        if 'shared surname' in match.get('match_reason', '').lower():
            factors['positive_factors'].append('Shared family name indicates connection')
        
        # Negative factors
        if confidence < 0.5:
            factors['negative_factors'].append('Low confidence score requires verification')
        
        if match_type == 'temporal_proximity':
            factors['negative_factors'].append('Time-based matching alone is not conclusive')
        
        # Neutral factors
        factors['neutral_factors'].append('Additional research needed to confirm relationship')
        
        return factors

    def analyze_family_network(self, family_tree_data: Dict[str, Any]) -> Dict[str, Any]:
        """Analyze family network structure and suggest improvements"""
        try:
            # Create network graph
            G = nx.Graph()
            
            # Add nodes and edges from family tree data
            persons = family_tree_data.get('persons', [])
            relationships = family_tree_data.get('relationships', [])
            
            for person in persons:
                G.add_node(person['id'], **person)
            
            for rel in relationships:
                G.add_edge(rel['person1_id'], rel['person2_id'], 
                          relationship=rel['relationship_type'])
            
            # Analyze network properties
            analysis = {
                'network_size': G.number_of_nodes(),
                'connections': G.number_of_edges(),
                'density': nx.density(G),
                'connected_components': nx.number_connected_components(G),
                'average_degree': sum(dict(G.degree()).values()) / G.number_of_nodes() if G.number_of_nodes() > 0 else 0,
                'isolated_persons': list(nx.isolates(G)),
                'central_persons': self._find_central_persons(G),
                'missing_connections': self._identify_missing_connections(G),
                'research_priorities': self._suggest_research_priorities(G)
            }
            
            return analysis
            
        except Exception as e:
            logger.error(f"Error in family network analysis: {str(e)}")
            return {'error': str(e)}

    def _find_central_persons(self, G: nx.Graph) -> List[Dict[str, Any]]:
        """Find most central persons in the family network"""
        if G.number_of_nodes() == 0:
            return []
        
        centrality = nx.degree_centrality(G)
        sorted_centrality = sorted(centrality.items(), key=lambda x: x[1], reverse=True)
        
        central_persons = []
        for node_id, centrality_score in sorted_centrality[:5]:
            node_data = G.nodes[node_id]
            central_persons.append({
                'person_id': node_id,
                'name': node_data.get('name', 'Unknown'),
                'centrality_score': centrality_score,
                'connections': G.degree(node_id)
            })
        
        return central_persons

    def _identify_missing_connections(self, G: nx.Graph) -> List[Dict[str, Any]]:
        """Identify potential missing connections in the family tree"""
        missing_connections = []
        
        # Look for persons who should be connected but aren't
        nodes = list(G.nodes(data=True))
        
        for i, (node1, data1) in enumerate(nodes):
            for j, (node2, data2) in enumerate(nodes[i+1:], i+1):
                if not G.has_edge(node1, node2):
                    # Check if they should be connected based on names, dates, etc.
                    connection_likelihood = self._calculate_connection_likelihood(data1, data2)
                    
                    if connection_likelihood > 0.5:
                        missing_connections.append({
                            'person1': data1.get('name', 'Unknown'),
                            'person2': data2.get('name', 'Unknown'),
                            'likelihood': connection_likelihood,
                            'suggested_relationship': self._suggest_relationship_type(data1, data2)
                        })
        
        return sorted(missing_connections, key=lambda x: x['likelihood'], reverse=True)[:10]

    def _calculate_connection_likelihood(self, person1: Dict, person2: Dict) -> float:
        """Calculate likelihood that two persons should be connected"""
        likelihood = 0.0
        
        # Name similarity
        name1 = person1.get('name', '').lower()
        name2 = person2.get('name', '').lower()
        
        if name1 and name2:
            # Check for shared surnames
            name1_parts = name1.split()
            name2_parts = name2.split()
            
            if len(name1_parts) > 1 and len(name2_parts) > 1:
                if name1_parts[-1] == name2_parts[-1]:
                    likelihood += 0.4
        
        # Age proximity
        birth1 = person1.get('birth_date')
        birth2 = person2.get('birth_date')
        
        if birth1 and birth2:
            try:
                year1 = int(str(birth1)[:4])
                year2 = int(str(birth2)[:4])
                age_diff = abs(year1 - year2)
                
                if age_diff <= 5:
                    likelihood += 0.3
                elif age_diff <= 25:
                    likelihood += 0.2
            except (ValueError, TypeError):
                pass
        
        # Location proximity
        location1 = person1.get('birth_place', '').lower()
        location2 = person2.get('birth_place', '').lower()
        
        if location1 and location2 and location1 == location2:
            likelihood += 0.3
        
        return min(1.0, likelihood)

    def _suggest_relationship_type(self, person1: Dict, person2: Dict) -> str:
        """Suggest the most likely relationship type between two persons"""
        # Simple heuristic based on age difference
        birth1 = person1.get('birth_date')
        birth2 = person2.get('birth_date')
        
        if birth1 and birth2:
            try:
                year1 = int(str(birth1)[:4])
                year2 = int(str(birth2)[:4])
                age_diff = abs(year1 - year2)
                
                if age_diff <= 5:
                    return 'sibling'
                elif 15 <= age_diff <= 40:
                    return 'parent_child'
                elif age_diff <= 15:
                    return 'cousin'
                else:
                    return 'distant_relative'
            except (ValueError, TypeError):
                pass
        
        return 'unknown'

    def _suggest_research_priorities(self, G: nx.Graph) -> List[Dict[str, Any]]:
        """Suggest research priorities based on network analysis"""
        priorities = []
        
        # Isolated persons need more research
        isolated = list(nx.isolates(G))
        if isolated:
            priorities.append({
                'priority': 'High',
                'task': 'Research isolated family members',
                'description': f'Focus on connecting {len(isolated)} isolated persons to the main family tree',
                'persons_affected': len(isolated)
            })
        
        # Persons with few connections
        low_degree_nodes = [node for node, degree in G.degree() if degree == 1]
        if low_degree_nodes:
            priorities.append({
                'priority': 'Medium',
                'task': 'Expand connections for peripheral family members',
                'description': f'Research additional relationships for {len(low_degree_nodes)} persons with minimal connections',
                'persons_affected': len(low_degree_nodes)
            })
        
        # Missing generational connections
        priorities.append({
            'priority': 'Medium',
            'task': 'Fill generational gaps',
            'description': 'Look for missing parents, grandparents, or children to complete family lines',
            'persons_affected': 'Variable'
        })
        
        return priorities
