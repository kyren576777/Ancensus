import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

const SatelliteData = () => {
  const [satelliteData, setSatelliteData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRegion, setSelectedRegion] = useState('india');
  const [selectedLayer, setSelectedLayer] = useState('population');
  const [timeRange, setTimeRange] = useState('current');
  const [analysisResults, setAnalysisResults] = useState(null);
  const [mapView, setMapView] = useState('2d');
  const mapRef = useRef(null);

  useEffect(() => {
    fetchSatelliteData();
    initializeMap();
  }, [selectedRegion, selectedLayer, timeRange]);

  const fetchSatelliteData = async () => {
    try {
      const response = await axios.get('/api/v5/satellite/data', {
        params: {
          region: selectedRegion,
          layer: selectedLayer,
          timeRange: timeRange
        }
      });
      setSatelliteData(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching satellite data:', error);
      setLoading(false);
    }
  };

  const initializeMap = () => {
    // Initialize satellite map view
    // This would integrate with mapping libraries like Leaflet, Mapbox, or Google Maps
    console.log('Initializing satellite map for:', selectedRegion);
  };

  const analyzeSatelliteData = async (analysisType) => {
    try {
      setLoading(true);
      const response = await axios.post('/api/v5/satellite/analyze', {
        region: selectedRegion,
        analysisType,
        layer: selectedLayer
      });
      setAnalysisResults(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error analyzing satellite data:', error);
      setLoading(false);
    }
  };

  const mockSatelliteData = {
    populationDensity: {
      mumbai: 20694,
      delhi: 11320,
      bangalore: 4378,
      chennai: 26903,
      kolkata: 24252
    },
    landUse: {
      urban: 35.2,
      agricultural: 45.8,
      forest: 12.3,
      water: 4.1,
      other: 2.6
    },
    environmentalData: {
      airQuality: 156, // AQI
      temperature: 28.5, // Celsius
      humidity: 72, // Percentage
      vegetation: 0.65 // NDVI
    }
  };

  const regions = [
    { value: 'india', label: 'All India' },
    { value: 'mumbai', label: 'Mumbai Metropolitan' },
    { value: 'delhi', label: 'Delhi NCR' },
    { value: 'bangalore', label: 'Bangalore Urban' },
    { value: 'chennai', label: 'Chennai Metropolitan' },
    { value: 'kolkata', label: 'Kolkata Metropolitan' },
    { value: 'hyderabad', label: 'Hyderabad' },
    { value: 'pune', label: 'Pune' }
  ];

  const layers = [
    { value: 'population', label: 'Population Density' },
    { value: 'landuse', label: 'Land Use Classification' },
    { value: 'vegetation', label: 'Vegetation Index (NDVI)' },
    { value: 'temperature', label: 'Surface Temperature' },
    { value: 'pollution', label: 'Air Quality' },
    { value: 'water', label: 'Water Bodies' },
    { value: 'infrastructure', label: 'Infrastructure' },
    { value: 'agriculture', label: 'Agricultural Areas' }
  ];

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">Satellite Data Analysis</h1>
        
        {/* Control Panel */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Region</label>
              <select
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                {regions.map((region) => (
                  <option key={region.value} value={region.value}>
                    {region.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Data Layer</label>
              <select
                value={selectedLayer}
                onChange={(e) => setSelectedLayer(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                {layers.map((layer) => (
                  <option key={layer.value} value={layer.value}>
                    {layer.label}
                  </option>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Time Range</label>
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2"
              >
                <option value="current">Current (2024)</option>
                <option value="1year">Last 1 Year</option>
                <option value="5years">Last 5 Years</option>
                <option value="10years">Last 10 Years</option>
                <option value="historical">Historical (2000-2024)</option>
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">View Mode</label>
              <div className="flex space-x-2">
                <button
                  onClick={() => setMapView('2d')}
                  className={`flex-1 py-2 px-3 rounded-md text-sm ${
                    mapView === '2d' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  2D
                </button>
                <button
                  onClick={() => setMapView('3d')}
                  className={`flex-1 py-2 px-3 rounded-md text-sm ${
                    mapView === '3d' 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  3D
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Satellite Map View */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-semibold">Satellite Imagery</h3>
            <div className="flex space-x-2">
              <button
                onClick={() => analyzeSatelliteData('population')}
                className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
              >
                Analyze Population
              </button>
              <button
                onClick={() => analyzeSatelliteData('environmental')}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                Environmental Analysis
              </button>
            </div>
          </div>
          
          <div 
            ref={mapRef}
            className="w-full h-96 bg-gray-200 rounded-lg flex items-center justify-center"
          >
            {loading ? (
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Loading satellite imagery...</p>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <p className="text-gray-600">
                  Satellite Map View for {regions.find(r => r.value === selectedRegion)?.label}
                </p>
                <p className="text-sm text-gray-500 mt-2">
                  Layer: {layers.find(l => l.value === selectedLayer)?.label} | Mode: {mapView.toUpperCase()}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Data Insights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Population Density</h3>
            <div className="space-y-4">
              {Object.entries(mockSatelliteData.populationDensity).map(([city, density]) => (
                <div key={city} className="flex justify-between items-center">
                  <span className="capitalize text-gray-700">{city}</span>
                  <span className="font-semibold text-blue-600">{density.toLocaleString()}/km²</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Land Use Distribution</h3>
            <div className="space-y-3">
              {Object.entries(mockSatelliteData.landUse).map(([type, percentage]) => (
                <div key={type} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="capitalize text-gray-700">{type}</span>
                    <span className="font-semibold">{percentage}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full" 
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Environmental Metrics</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Air Quality Index</span>
                <span className={`font-semibold ${
                  mockSatelliteData.environmentalData.airQuality > 150 ? 'text-red-600' : 
                  mockSatelliteData.environmentalData.airQuality > 100 ? 'text-yellow-600' : 'text-green-600'
                }`}>
                  {mockSatelliteData.environmentalData.airQuality}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Avg Temperature</span>
                <span className="font-semibold text-orange-600">
                  {mockSatelliteData.environmentalData.temperature}°C
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Humidity</span>
                <span className="font-semibold text-blue-600">
                  {mockSatelliteData.environmentalData.humidity}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-700">Vegetation Index</span>
                <span className="font-semibold text-green-600">
                  {mockSatelliteData.environmentalData.vegetation}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Analysis Results */}
        {analysisResults && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-8">
            <h3 className="text-xl font-semibold mb-4">Analysis Results</h3>
            <div className="bg-blue-50 p-4 rounded-lg">
              <pre className="text-sm overflow-x-auto whitespace-pre-wrap">
                {JSON.stringify(analysisResults, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {/* Satellite Features */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Historical Comparison</h3>
            <div className="space-y-4">
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Urban Expansion</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Compare urban growth patterns over the last decade
                </p>
                <div className="flex space-x-2">
                  <button className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">
                    2014 vs 2024
                  </button>
                  <button className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-300">
                    View Timeline
                  </button>
                </div>
              </div>
              
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="font-medium text-gray-900 mb-2">Population Migration</h4>
                <p className="text-sm text-gray-600 mb-3">
                  Track population movement patterns using satellite data
                </p>
                <div className="flex space-x-2">
                  <button className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700">
                    Generate Report
                  </button>
                  <button className="bg-gray-200 text-gray-700 px-3 py-1 rounded text-sm hover:bg-gray-300">
                    Export Data
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h3 className="text-xl font-semibold mb-4">Real-time Monitoring</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                <div>
                  <p className="font-medium text-green-800">Satellite Connection</p>
                  <p className="text-sm text-green-600">ISRO CARTOSAT-3</p>
                </div>
                <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <div>
                  <p className="font-medium text-blue-800">Data Refresh Rate</p>
                  <p className="text-sm text-blue-600">Every 6 hours</p>
                </div>
                <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-yellow-50 rounded-lg">
                <div>
                  <p className="font-medium text-yellow-800">Processing Status</p>
                  <p className="text-sm text-yellow-600">AI Analysis in progress</p>
                </div>
                <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Export and Tools */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold mb-4">Export & Tools</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button className="bg-purple-600 text-white py-3 px-4 rounded-md hover:bg-purple-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Export GeoTIFF
            </button>
            
            <button className="bg-green-600 text-white py-3 px-4 rounded-md hover:bg-green-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Generate Report
            </button>
            
            <button className="bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
              </svg>
              Share Analysis
            </button>
            
            <button className="bg-orange-600 text-white py-3 px-4 rounded-md hover:bg-orange-700 text-center">
              <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              Live Monitor
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SatelliteData;
