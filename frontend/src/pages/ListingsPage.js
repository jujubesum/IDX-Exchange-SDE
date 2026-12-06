import React, { useState, useEffect } from 'react';
import { fetchProperties } from '../api/client.js';
import PropertyCard from '../components/PropertyCard';
import PropertyFilters from '../components/PropertyFilters';
import Pagination from '../components/Pagination';

export default function ListingsPage() {
    const [properties, setProperties] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filters, setFilters] = useState({});
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 20;
    const totalPages = Math.ceil(total / ITEMS_PER_PAGE);
    // Pages are 1-based for people, so page 1 starts at item 1. End is capped at total
    // so the last page doesn't claim "Showing 41-60 of 47".
    const start = (currentPage - 1) * ITEMS_PER_PAGE + 1;
    const end = Math.min(currentPage * ITEMS_PER_PAGE, total);

    function handleSearch(newFilters){
        setFilters(newFilters);
        // Page numbers mean nothing for a new result set (page 5 of a 2-page result is
        // empty). Resetting in the same handler batches both updates into a single fetch.
        setCurrentPage(1);
    }

    function handlePageChange(page){
        setCurrentPage(page);
        // Scrolling lives here, not in the effect, so the page doesn't jump on first
        // load or when filters change.
        window.scrollTo(0, 0);
    }

    useEffect(() => {
        // Responses can arrive out of order (search, clear, search again). The cleanup
        // below marks this run as stale, so an old response can't overwrite newer results.
        // That is what caused old results to flash after Clear.
        let ignore = false;

        async function loadProperties() {
            try {
                setLoading(true);
                setError(null);

                const data = await fetchProperties({
                    ...filters,
                    limit: ITEMS_PER_PAGE,
                    // The API wants a 0-based offset; the UI works in 1-based pages.
                    offset: (currentPage - 1) * ITEMS_PER_PAGE,
                });

                if (ignore) return;
                setProperties(data.response);
                setTotal(data.total);
            } catch (err) {
                if (!ignore) setError(err.message || "Failed to load properties.");
            } finally {
                // Guarded too: a stale run must not turn off the newer run's spinner.
                if (!ignore) setLoading(false);
            }
        }

        loadProperties();

        return () => {
            ignore = true;
        };
        // Refetch when the filters or the page change.
    }, [filters, currentPage]);

    return (
        <div>
            <h1>Property Listings</h1>

            {/* Always rendered, never swapped for the loading message. Unmounting the form
                would wipe whatever the user had typed into it. */}
            <PropertyFilters onSearch={handleSearch} />

            {loading && <p>Loading properties...</p>}

            {error && (
                <div style={{ color: "red", padding: "20px" }}>
                    <h2>Unable to Load Properties</h2>
                    <p>{error}</p>
                </div>
            )}

            {/* Only after loading finishes, so "No properties" can't flash while a
                request is still in flight. */}
            {!loading && !error && (
                <>
                    <p>Showing {start}-{end} of {total} properties</p>

                    {properties.length === 0 ? (
                        <p>
                            No properties match your filters. Try widening your
                            price range or clearing filters.
                        </p>
                    ) : (
                        <div className="property-grid">
                            {properties.map((property, index) => (
                                <PropertyCard
                                    key={property.L_ListingID ?? index}
                                    property={property}
                                />
                            ))}
                        </div>
                    )}

                    <Pagination
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                    />
                </>
            )}
        </div>
    );
}