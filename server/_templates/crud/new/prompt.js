module.exports = [
  {
    type: 'input',
    name: 'name',
    message: 'Resource name (e.g. product-master):',
    validate: (value) => (value ? true : 'Name is required'),
  },
  {
    type: 'input',
    name: 'fields',
    message: 'Fields (comma-separated, e.g. name:string,code:string,description:string):',
    validate: (value) => (value ? true : 'At least one field is required'),
  },
];
