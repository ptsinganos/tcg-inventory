export const tools = [
  {
    type: 'function',
    function: {
      name: 'query_cards',
      description: 'Search for cards in the inventory with filters.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Partial name of the card' },
          type: { type: 'string', enum: ['supporter', 'item', 'stadium', 'energy', 'tool'], description: 'Card type' },
          regulation: { type: 'string', description: 'Regulation mark (e.g., G, F, H)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_decks',
      description: 'List all existing decks.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_deck_details',
      description: 'Get details of a specific deck including its cards.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'The ID of the deck' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_deck',
      description: 'Create a new deck.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Name of the deck' },
          description: { type: 'string', description: 'Description of the deck' },
        },
        required: ['name'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_deck',
      description: 'Update a deck\'s name or description.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'The ID of the deck' },
          name: { type: 'string', description: 'New name of the deck' },
          description: { type: 'string', description: 'New description of the deck' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_to_deck',
      description: 'Add a card to a deck.',
      parameters: {
        type: 'object',
        properties: {
          deckId: { type: 'number', description: 'The ID of the deck' },
          cardId: { type: 'number', description: 'The ID of the card' },
          quantity: { type: 'number', description: 'Quantity to add' },
        },
        required: ['deckId', 'cardId', 'quantity'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'remove_from_deck',
      description: 'Remove a card from a deck.',
      parameters: {
        type: 'object',
        properties: {
          deckId: { type: 'number', description: 'The ID of the deck' },
          cardId: { type: 'number', description: 'The ID of the card' },
          quantity: { type: 'number', description: 'Quantity to remove' },
        },
        required: ['deckId', 'cardId', 'quantity'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_inventory_summary',
      description: 'Get a summary of the total inventory.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_sql',
      description: 'Run a read-only SQL SELECT query on the database for complex information not covered by other tools.',
      parameters: {
        type: 'object',
        properties: {
          sql: { type: 'string', description: 'The SQL SELECT query to execute' },
        },
        required: ['sql'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_card',
      description: 'Add a new card to the inventory.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Name of the card' },
          type: { type: 'string', enum: ['supporter', 'item', 'stadium', 'energy', 'tool'], description: 'Card type' },
          regulation: { type: 'string', description: 'Regulation mark' },
          available: { type: 'number', description: 'Initial quantity available' },
        },
        required: ['name', 'type', 'available'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_card',
      description: 'Update an existing card in the inventory (e.g., change quantity).',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'The ID of the card' },
          available: { type: 'number', description: 'New total quantity available' },
          change: { type: 'number', description: 'Relative change in quantity (e.g., 1 to increase, -1 to decrease). Use either available OR change.' },
        },
        required: ['id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'delete_deck',
      description: 'Delete a deck and return all its cards to the inventory.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'number', description: 'The ID of the deck to delete' },
        },
        required: ['id'],
      },
    },
  },
];
