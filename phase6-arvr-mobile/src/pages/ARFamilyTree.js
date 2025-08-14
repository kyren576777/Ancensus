/**
 * AR Family Tree - Augmented Reality Family Tree Visualization
 * Features: 3D family tree in AR space, interactive nodes, historical context
 */

import React, { useState, useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Text, Box, Sphere, Line, Html } from '@react-three/drei';
import { useXR, Interactive } from '@react-three/xr';
import * as THREE from 'three';
import axios from 'axios';
import toast from 'react-hot-toast';

// AR Family Tree Node Component
const FamilyTreeNode = ({ person, position, onSelect, isSelected }) => {
  const meshRef = useRef();
  const [hovered, setHovered] = useState(false);
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = Math.sin(state.clock.elapsedTime) * 0.1;
      if (hovered) {
        meshRef.current.scale.setScalar(1.2);
      } else {
        meshRef.current.scale.setScalar(1);
      }
    }
  });

  return (
    <Interactive
      onSelect={() => onSelect(person)}
      onHover={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <group position={position} ref={meshRef}>
        {/* Person Avatar */}
        <Sphere args={[0.3, 16, 16]}>
          <meshStandardMaterial 
            color={isSelected ? '#4F46E5' : hovered ? '#7C3AED' : '#6B7280'}
            emissive={hovered ? '#1E1B4B' : '#000000'}
          />
        </Sphere>
        
        {/* Person Name */}
        <Text
          position={[0, -0.6, 0]}
          fontSize={0.15}
          color={isSelected ? '#4F46E5' : '#FFFFFF'}
          anchorX="center"
          anchorY="middle"
        >
          {person.name}
        </Text>
        
        {/* Birth/Death Years */}
        <Text
          position={[0, -0.8, 0]}
          fontSize={0.1}
          color="#9CA3AF"
          anchorX="center"
          anchorY="middle"
        >
          {person.birthYear} - {person.deathYear || 'Present'}
        </Text>
        
        {/* Relationship Indicator */}
        {person.relationship && (
          <Text
            position={[0, 0.6, 0]}
            fontSize={0.1}
            color="#F59E0B"
            anchorX="center"
            anchorY="middle"
          >
            {person.relationship}
          </Text>
        )}
        
        {/* Photo Frame (if available) */}
        {person.photoUrl && (
          <Box args={[0.4, 0.4, 0.02]} position={[0, 0, 0.35]}>
            <meshStandardMaterial color="#8B5CF6" />
          </Box>
        )}
      </group>
    </Interactive>
  );
};

// Connection Line Component
const FamilyConnection = ({ start, end, relationship }) => {
  const points = [
    new THREE.Vector3(...start),
    new THREE.Vector3(...end)
  ];
  
  const lineColor = relationship === 'spouse' ? '#EF4444' : 
                   relationship === 'parent' ? '#10B981' : '#6B7280';
  
  return (
    <Line
      points={points}
      color={lineColor}
      lineWidth={2}
      dashed={relationship === 'spouse'}
    />
  );
};

// AR Information Panel
const ARInfoPanel = ({ person, position }) => {
  if (!person) return null;
  
  return (
    <Html position={position} transform occlude>
      <div className="bg-black bg-opacity-80 text-white p-4 rounded-lg max-w-sm">
        <h3 className="text-lg font-bold mb-2">{person.name}</h3>
        <div className="space-y-1 text-sm">
          <p><span className="font-medium">Born:</span> {person.birthDate}</p>
          <p><span className="font-medium">Location:</span> {person.birthPlace}</p>
          {person.occupation && (
            <p><span className="font-medium">Occupation:</span> {person.occupation}</p>
          )}
          {person.spouse && (
            <p><span className="font-medium">Spouse:</span> {person.spouse}</p>
          )}
          <p><span className="font-medium">Children:</span> {person.children?.length || 0}</p>
        </div>
        
        {person.story && (
          <div className="mt-3 pt-3 border-t border-gray-600">
            <p className="text-xs text-gray-300">{person.story}</p>
          </div>
        )}
        
        <div className="mt-3 flex space-x-2">
          <button className="bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-xs">
            View Details
          </button>
          <button className="bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-xs">
            Add Story
          </button>
        </div>
      </div>
    </Html>
  );
};

// Main AR Family Tree Component
const ARFamilyTree = () => {
  const [familyData, setFamilyData] = useState([]);
  const [selectedPerson, setSelectedPerson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [treeLayout, setTreeLayout] = useState('hierarchical');
  const [showConnections, setShowConnections] = useState(true);
  const [arMode, setArMode] = useState('world'); // 'world' or 'face'
  
  const { isPresenting, player } = useXR();
  const { camera } = useThree();

  useEffect(() => {
    fetchFamilyTreeData();
  }, []);

  const fetchFamilyTreeData = async () => {
    try {
      const response = await axios.get('/api/v6/family-tree/ar-data');
      const processedData = processTreeData(response.data);
      setFamilyData(processedData);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching family tree data:', error);
      toast.error('Failed to load family tree data');
      setLoading(false);
    }
  };

  const processTreeData = (rawData) => {
    // Process and position family members in 3D space
    const generations = {};
    
    // Group by generation
    rawData.forEach(person => {
      const gen = person.generation || 0;
      if (!generations[gen]) generations[gen] = [];
      generations[gen].push(person);
    });

    // Calculate positions
    const processedData = [];
    Object.keys(generations).forEach((gen, genIndex) => {
      const members = generations[gen];
      const yPos = (parseInt(gen) - 2) * 2; // Center around generation 2
      
      members.forEach((person, memberIndex) => {
        const xPos = (memberIndex - (members.length - 1) / 2) * 1.5;
        const zPos = Math.random() * 0.5 - 0.25; // Slight random depth
        
        processedData.push({
          ...person,
          position: [xPos, yPos, zPos]
        });
      });
    });

    return processedData;
  };

  const generateConnections = () => {
    const connections = [];
    
    familyData.forEach(person => {
      // Parent-child connections
      if (person.parents) {
        person.parents.forEach(parentId => {
          const parent = familyData.find(p => p.id === parentId);
          if (parent) {
            connections.push({
              start: parent.position,
              end: person.position,
              relationship: 'parent'
            });
          }
        });
      }
      
      // Spouse connections
      if (person.spouseId) {
        const spouse = familyData.find(p => p.id === person.spouseId);
        if (spouse && person.id < spouse.id) { // Avoid duplicate lines
          connections.push({
            start: person.position,
            end: spouse.position,
            relationship: 'spouse'
          });
        }
      }
    });
    
    return connections;
  };

  const handlePersonSelect = (person) => {
    setSelectedPerson(person);
    toast.success(`Selected: ${person.name}`);
  };

  const toggleTreeLayout = () => {
    setTreeLayout(prev => prev === 'hierarchical' ? 'circular' : 'hierarchical');
    // Recalculate positions based on new layout
    const updatedData = processTreeData(familyData);
    setFamilyData(updatedData);
  };

  if (loading) {
    return (
      <Html center>
        <div className="text-white text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
          <p>Loading AR Family Tree...</p>
        </div>
      </Html>
    );
  }

  const connections = showConnections ? generateConnections() : [];

  return (
    <group>
      {/* Ambient lighting for AR */}
      <ambientLight intensity={0.6} />
      <pointLight position={[10, 10, 10]} intensity={0.8} />
      
      {/* Family Tree Nodes */}
      {familyData.map((person) => (
        <FamilyTreeNode
          key={person.id}
          person={person}
          position={person.position}
          onSelect={handlePersonSelect}
          isSelected={selectedPerson?.id === person.id}
        />
      ))}
      
      {/* Family Connections */}
      {connections.map((connection, index) => (
        <FamilyConnection
          key={index}
          start={connection.start}
          end={connection.end}
          relationship={connection.relationship}
        />
      ))}
      
      {/* Information Panel */}
      {selectedPerson && (
        <ARInfoPanel
          person={selectedPerson}
          position={[selectedPerson.position[0] + 1, selectedPerson.position[1], selectedPerson.position[2]]}
        />
      )}
      
      {/* AR Controls */}
      <Html position={[-3, 3, 0]} transform>
        <div className="bg-black bg-opacity-70 text-white p-3 rounded-lg">
          <h4 className="font-bold mb-2">AR Controls</h4>
          <div className="space-y-2">
            <button
              onClick={toggleTreeLayout}
              className="block w-full bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm"
            >
              Layout: {treeLayout}
            </button>
            <button
              onClick={() => setShowConnections(!showConnections)}
              className="block w-full bg-green-600 hover:bg-green-700 px-3 py-1 rounded text-sm"
            >
              {showConnections ? 'Hide' : 'Show'} Connections
            </button>
            <button
              onClick={() => setSelectedPerson(null)}
              className="block w-full bg-gray-600 hover:bg-gray-700 px-3 py-1 rounded text-sm"
            >
              Clear Selection
            </button>
          </div>
        </div>
      </Html>
      
      {/* Generation Labels */}
      {[-2, -1, 0, 1, 2].map(gen => (
        <Text
          key={gen}
          position={[-4, gen * 2, 0]}
          fontSize={0.2}
          color="#9CA3AF"
          anchorX="center"
          anchorY="middle"
        >
          Gen {gen + 3}
        </Text>
      ))}
      
      {/* AR Instructions */}
      {isPresenting && (
        <Html position={[0, -4, 0]} center>
          <div className="text-white text-center bg-black bg-opacity-70 p-4 rounded-lg">
            <p className="text-sm mb-2">👆 Tap on family members to learn more</p>
            <p className="text-xs text-gray-300">Move around to explore your family tree in 3D</p>
          </div>
        </Html>
      )}
    </group>
  );
};

export default ARFamilyTree;
